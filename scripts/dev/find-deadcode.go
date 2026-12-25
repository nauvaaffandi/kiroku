package main

import (
	"bufio"
	"encoding/json"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
)

// fileInfo holds parsed export metadata for a single source file.
type fileInfo struct {
	path      string
	local     map[string]bool   // names declared/exported locally (incl. "default")
	reNamed   map[string]reExport // alias -> re-export {source, orig}
	reStar    []string          // `export * from` source specifiers
	defaultFrom string          // `export default from` source specifier
	hasDefault  bool
}

type reExport struct {
	source string // specifier as written in file
	orig   string // original name exported by the source file
}

var (
	srcDir      string
	exts        = map[string]bool{".ts": true, ".vue": true, ".js": true, ".mjs": true, ".txt": true}
	skipBase    = map[string]bool{"index.ts": true, "index.vue": true, "index.js": true, "index.mjs": true}

	files         []string                      // all scanned source files (abs)
	infoByFile    map[string]*fileInfo        // abs path -> parsed info
	resolvedCache map[string]map[string]string // abs path -> name -> def file abs path (memoized)

	used          map[string]bool // abs file path -> used
	unresolved    []string        // specifiers that could not be resolved to a file
	unresolvedSet map[string]bool
	pkgDeps       map[string]bool // known package names from package.json (external, not dead code)
)

func isIdentChar(ch byte) bool {
	return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || (ch >= '0' && ch <= '9') || ch == '_' || ch == '$'
}

func isSpace(ch byte) bool {
	return ch == ' ' || ch == '\t' || ch == '\n' || ch == '\r'
}

func skipSpaces(s string, i int) int {
	for i < len(s) && isSpace(s[i]) {
		i++
	}
	return i
}

func readQuoted(s string, i int) int {
	quote := s[i]
	i++
	for i < len(s) {
		if s[i] == '\\' && i+1 < len(s) {
			i += 2
			continue
		}
		if s[i] == byte(quote) {
			i++
			return i
		}
		i++
	}
	return i
}

func stripComments(s string) string {
	var b strings.Builder
	i := 0
	for i < len(s) {
		if i+1 < len(s) && s[i] == '/' && s[i+1] == '/' {
			for i < len(s) && s[i] != '\n' {
				i++
			}
			if i < len(s) {
				b.WriteByte('\n')
				i++
			}
			continue
		}
		if i+1 < len(s) && s[i] == '/' && s[i+1] == '*' {
			i += 2
			for i+1 < len(s) && !(s[i] == '*' && s[i+1] == '/') {
				i++
			}
			i += 2
			b.WriteByte(' ')
			continue
		}
		b.WriteByte(s[i])
		i++
	}
	return b.String()
}

// parseNames splits an import/export clause like "a, b as c, default as X"
// into the exported/imported names (aliases), stripping a leading "type ".
func parseNames(clause string) []string {
	clause = strings.TrimSpace(clause)
	clause = strings.TrimPrefix(clause, "type ")
	clause = strings.TrimSpace(clause)
	if clause == "" {
		return nil
	}
	if strings.HasPrefix(clause, "{") && strings.HasSuffix(clause, "}") {
		clause = clause[1 : len(clause)-1]
	}
	var out []string
	for _, part := range strings.Split(clause, ",") {
		part = strings.TrimSpace(part)
		if part == "" {
			continue
		}
		// "a as b" -> b ; "a" -> a ; strip leading "type "
		if idx := strings.Index(part, " as "); idx >= 0 {
			part = part[idx+4:]
		} else if idx := strings.Index(part, "as"); idx >= 0 && (idx == 0 || part[idx-1] == ' ') && (idx+2 == len(part) || part[idx+2] == ' ') {
			part = part[idx+2:]
		}
		part = strings.TrimSpace(part)
		part = strings.TrimPrefix(part, "type ")
		part = strings.TrimSpace(part)
		if part == "" || part == "*" {
			continue
		}
		out = append(out, part)
	}
	return out
}

func fileExists(path string) bool {
	info, err := os.Stat(path)
	if err != nil {
		return false
	}
	return !info.IsDir()
}

// resolveSpec resolves an import specifier to an absolute src file path.
// Returns "" for external packages or unresolvable specifiers.
func resolveSpec(spec, fromDir string) string {
	// strip Vite query suffixes like ?raw, ?url
	if idx := strings.Index(spec, "?"); idx >= 0 {
		spec = spec[:idx]
	}
	var candidate string
	if strings.HasPrefix(spec, "@/") {
		candidate = filepath.Join(srcDir, strings.TrimPrefix(spec, "@/"))
	} else if strings.HasPrefix(spec, "./") || strings.HasPrefix(spec, "../") || strings.HasPrefix(spec, "/") {
		candidate = filepath.Join(fromDir, spec)
	} else {
		return "" // external package (vue, pinia, @lucide/vue, ...)
	}
	candidate = filepath.Clean(candidate)

	tries := []string{
		candidate,
		candidate + ".ts",
		candidate + ".vue",
		candidate + ".js",
		candidate + ".mjs",
		filepath.Join(candidate, "index.ts"),
		filepath.Join(candidate, "index.vue"),
		filepath.Join(candidate, "index.js"),
		filepath.Join(candidate, "index.mjs"),
	}
	for _, t := range tries {
		if fileExists(t) {
			return t
		}
	}
	return ""
}

func isBarrel(path string) bool {
	base := filepath.Base(path)
	return skipBase[base]
}

// parseFile extracts export metadata from a source file.
func parseFile(path string) *fileInfo {
	data, err := os.ReadFile(path)
	if err != nil {
		fmt.Fprintf(os.Stderr, "failed to read %s: %v\n", path, err)
		return &fileInfo{path: path, local: map[string]bool{}, reNamed: map[string]reExport{}}
	}
	content := stripComments(string(data))

	info := &fileInfo{
		path:      path,
		local:     map[string]bool{},
		reNamed:   map[string]reExport{},
		reStar:    []string{},
	}

	// Work on a masked copy so `export ... from` regions aren't re-read as local exports.
	masked := string(content)

	maskedBytes := []byte(content)
	maskRegion := func(start, end int) {
		for i := start; i < end; i++ {
			maskedBytes[i] = ' '
		}
	}

	// --- export ... from patterns ---
	reNamedFrom := regexp.MustCompile(`(?s)export\s*\{([^}]*?)\}\s*from\s*['"]([^'"]+)['"]`)
	for _, m := range reNamedFrom.FindAllStringSubmatchIndex(content, -1) {
		clause := content[m[2]:m[3]]
		spec := content[m[4]:m[5]]
		names := parseNames(clause)
		// alias -> {source, orig}. For "export { default as BaseButton } from './x.vue'",
		// parseNames returns ["BaseButton"], but orig is "default". We recover orig by
		// checking if the clause contains " as ".
		for _, alias := range names {
			orig := alias
			// try to find "orig as alias" within clause
			for _, part := range strings.Split(clause, ",") {
				part = strings.TrimSpace(part)
				if strings.Contains(part, " as ") {
					ps := strings.Split(part, " as ")
					left := strings.TrimSpace(ps[0])
					right := strings.TrimSpace(ps[1])
					if right == alias {
						orig = left
						break
					}
				}
			}
			info.reNamed[alias] = reExport{source: spec, orig: orig}
		}
		maskRegion(m[0], m[1])
	}

	reStarFrom := regexp.MustCompile(`export\s*\*\s*from\s*['"]([^'"]+)['"]`)
	for _, m := range reStarFrom.FindAllStringSubmatchIndex(content, -1) {
		info.reStar = append(info.reStar, content[m[2]:m[3]])
		maskRegion(m[0], m[1])
	}

	reDefaultFrom := regexp.MustCompile(`export\s+default\s+from\s*['"]([^'"]+)['"]`)
	for _, m := range reDefaultFrom.FindAllStringSubmatchIndex(content, -1) {
		info.defaultFrom = content[m[2]:m[3]]
		info.hasDefault = true
		maskRegion(m[0], m[1])
	}

	masked = string(maskedBytes)

	// --- local declarations / named exports (no "from") ---
	reDecl := regexp.MustCompile(`(?m)^\s*export\s+(?:function|const|class|interface|type|enum)\s+([A-Za-z_]\w*)`)
	for _, m := range reDecl.FindAllStringSubmatch(masked, -1) {
		info.local[m[1]] = true
	}

	reDefault := regexp.MustCompile(`(?m)^\s*export\s+default\b`)
	if reDefault.MatchString(masked) {
		info.local["default"] = true
		info.hasDefault = true
	}

	reLocalBlock := regexp.MustCompile(`(?s)export\s*\{([^}]*?)\}\s*(?:;|$)`)
	for _, m := range reLocalBlock.FindAllStringSubmatchIndex(masked, -1) {
		for _, name := range parseNames(content[m[2]:m[3]]) {
			info.local[name] = true
		}
	}

	return info
}

// isBarrel reports whether a parsed file is a barrel index (no local declarations, only
// `export ... from` / `export * from` / `export default from` re-exports). Barrels are
// intentionally not imported by path, so they are excluded from the dead-code report unless
// someone explicitly imports "./index.ts".
func (f *fileInfo) isBarrel() bool {
	if len(f.local) > 0 {
		return false
	}
	return len(f.reNamed) > 0 || len(f.reStar) > 0 || f.defaultFrom != ""
}

// resolvedExports returns name -> def file for a file, resolving barrel re-exports recursively.
func resolvedExports(path string, visiting map[string]bool) map[string]string {
	if cached, ok := resolvedCache[path]; ok {
		return cached
	}
	if visiting[path] {
		return map[string]string{} // cycle guard
	}
	if visiting == nil {
		visiting = map[string]bool{}
	}
	visiting[path] = true

	info := infoByFile[path]
	if info == nil {
		resolvedCache[path] = map[string]string{}
		return resolvedCache[path]
	}

	out := map[string]string{}
	for name := range info.local {
		out[name] = path
	}
	if info.defaultFrom != "" {
		tgt := resolveSpec(info.defaultFrom, filepath.Dir(path))
		if tgt != "" {
			out["default"] = tgt
		} else {
			out["default"] = path
		}
	}
	for alias, re := range info.reNamed {
		tgt := resolveSpec(re.source, filepath.Dir(path))
		if tgt == "" {
			continue
		}
		tmap := resolvedExports(tgt, visiting)
		defFile := tmap[re.orig]
		if defFile == "" {
			defFile = tgt
		}
		out[alias] = defFile
	}
	for _, spec := range info.reStar {
		tgt := resolveSpec(spec, filepath.Dir(path))
		if tgt == "" {
			continue
		}
		tmap := resolvedExports(tgt, visiting)
		for name, def := range tmap {
			if _, exists := out[name]; !exists {
				out[name] = def
			}
		}
	}

	delete(visiting, path)
	resolvedCache[path] = out
	return out
}

// markUsed marks a file and its barrel (if any) as used.
func markUsed(path string) {
	if path == "" {
		return
	}
	used[path] = true
}

// scanImports returns every import target reachable from a single source file.
// It does not mark anything globally; the caller decides reachability.
func scanImports(path string) []string {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil
	}
	content := stripComments(string(data))
	fromDir := filepath.Dir(path)

	var targets []string

	// static: (import|export) <clause> from 'spec'
	reStatic := regexp.MustCompile(`(?s)(?:import|export)\s+(?:inline\s+|type\s+)?([^;]*?)\s+from\s*['"]([^'"]+)['"]`)
	for _, m := range reStatic.FindAllStringSubmatch(content, -1) {
		clause := m[1]
		spec := m[2]
		tgt := resolveSpec(spec, fromDir)
		if tgt == "" {
			addUnresolved(spec)
			continue
		}
		targets = append(targets, tgt)
		names := parseNames(clause)
		// namespace / side-effect: nothing more to resolve
		if isBarrel(tgt) && len(names) > 0 {
			bmap := resolvedExports(tgt, nil)
			for _, name := range names {
				if def := bmap[name]; def != "" {
					targets = append(targets, def)
				}
			}
		}
	}

	// dynamic: import('spec')
	reDyn := regexp.MustCompile(`import\s*\(\s*['"]([^'"]+)['"]\s*\)`)
	for _, m := range reDyn.FindAllStringSubmatch(content, -1) {
		spec := m[1]
		tgt := resolveSpec(spec, fromDir)
		if tgt == "" {
			addUnresolved(spec)
			continue
		}
		targets = append(targets, tgt)
	}

	// side-effect: import 'spec'
	reSide := regexp.MustCompile(`(?m)^\s*import\s+['"]([^'"]+)['"]`)
	for _, m := range reSide.FindAllStringSubmatch(content, -1) {
		spec := m[1]
		tgt := resolveSpec(spec, fromDir)
		if tgt == "" {
			addUnresolved(spec)
			continue
		}
		targets = append(targets, tgt)
	}

	return targets
}

func addUnresolved(spec string) {
	if isKnownPkg(spec) {
		return // known external package from package.json, not dead/unresolved
	}
	if unresolvedSet == nil {
		unresolvedSet = map[string]bool{}
	}
	if unresolvedSet[spec] {
		return
	}
	unresolvedSet[spec] = true
	unresolved = append(unresolved, spec)
}

// isKnownPkg reports whether spec refers to a known package from package.json
// (exact name match or a subpath like "dayjs/plugin/relativeTime").
func isKnownPkg(spec string) bool {
	if pkgDeps[spec] {
		return true
	}
	for pkg := range pkgDeps {
		if strings.HasPrefix(spec, pkg+"/") {
			return true
		}
	}
	return false
}

func loadPkgDeps(pkgPath string) {
	data, err := os.ReadFile(pkgPath)
	if err != nil {
		fmt.Fprintf(os.Stderr, "failed to read package.json: %v\n", err)
		return
	}
	var pkg struct {
		Dependencies     map[string]string `json:"dependencies"`
		DevDependencies  map[string]string `json:"devDependencies"`
		PeerDependencies map[string]string `json:"peerDependencies"`
	}
	if err := json.Unmarshal(data, &pkg); err != nil {
		fmt.Fprintf(os.Stderr, "failed to parse package.json: %v\n", err)
		return
	}
	for _, m := range []map[string]string{pkg.Dependencies, pkg.DevDependencies, pkg.PeerDependencies} {
		for name := range m {
			pkgDeps[name] = true
		}
	}
}

func main() {
	for _, arg := range os.Args[1:] {
		if arg == "-help" {
			printDeadcodeHelp()
			os.Exit(0)
		}
	}

	root, err := os.Getwd()
	if err != nil {
		fmt.Fprintf(os.Stderr, "failed to get working directory: %v\n", err)
		os.Exit(1)
	}
	srcDir = filepath.Join(root, "src")
	infoByFile = map[string]*fileInfo{}
	resolvedCache = map[string]map[string]string{}
	used = map[string]bool{}
	pkgDeps = map[string]bool{}
	loadPkgDeps(filepath.Join(root, "package.json"))

	err = filepath.WalkDir(srcDir, func(path string, entry os.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if entry.IsDir() {
			return nil
		}
		ext := filepath.Ext(path)
		if !exts[ext] {
			return nil
		}
		if strings.HasSuffix(path, ".d.ts") {
			return nil
		}
		files = append(files, path)
		infoByFile[path] = parseFile(path)
		return nil
	})
	if err != nil {
		fmt.Fprintf(os.Stderr, "failed to walk src: %v\n", err)
		os.Exit(1)
	}

	sort.Strings(files)

	// mark entry points
	markUsed(filepath.Join(srcDir, "main.ts"))
	markUsed(filepath.Join(srcDir, "router", "index.ts"))

	// BFS reachability from entry points: only files reachable via static/dynamic
	// imports from main.ts or router/index.ts are considered "used".
	entryPoints := []string{
		filepath.Join(srcDir, "main.ts"),
		filepath.Join(srcDir, "router", "index.ts"),
	}
	scanned := map[string]bool{}
	var queue []string
	for _, ep := range entryPoints {
		used[ep] = true
		queue = append(queue, ep)
	}
	for len(queue) > 0 {
		f := queue[0]
		queue = queue[1:]
		if scanned[f] {
			continue
		}
		scanned[f] = true
		for _, tgt := range scanImports(f) {
			if !used[tgt] {
				used[tgt] = true
				queue = append(queue, tgt)
			}
		}
	}

	var dead []string
	for _, f := range files {
		if used[f] {
			continue
		}
		if infoByFile[f] != nil && infoByFile[f].isBarrel() {
			continue
		}
		dead = append(dead, f)
	}
	sort.Strings(dead)

	w := bufio.NewWriter(os.Stdout)
	defer w.Flush()

	fmt.Fprintln(w, "DEAD CODE SCAN")
	fmt.Fprintf(w, "Scanned files: %d\n", len(files))
	fmt.Fprintf(w, "Used files:    %d\n", len(files)-len(dead))
	fmt.Fprintf(w, "Dead files:    %d\n", len(dead))
	fmt.Fprintln(w, "")
	fmt.Fprintln(w, "Entry points treated as used: src/main.ts, src/router/index.ts")
	fmt.Fprintln(w, "")

	if len(dead) > 0 {
		fmt.Fprintln(w, "Dead files (never imported by another src file):")
		for _, f := range dead {
			r, _ := filepath.Rel(root, f)
			fmt.Fprintf(w, "  %s\n", r)
		}
		fmt.Fprintln(w, "")
	} else {
		fmt.Fprintln(w, "No dead code detected.")
	}

	if len(unresolved) > 0 {
		fmt.Fprintln(w, "Unresolved import specifiers (external or missing):")
		sort.Strings(unresolved)
		for _, s := range unresolved {
			fmt.Fprintf(w, "  %s\n", s)
		}
		fmt.Fprintln(w, "")
	}

	fmt.Fprintln(w, "Note: this is a heuristic. Verify before deleting — some files (e.g. route views,")
	fmt.Fprintln(w, "composables called indirectly) may be referenced outside static imports.")
}

func printDeadcodeHelp() {
	fmt.Println("FIND-DEADCODE — scan src/ untuk file yang tidak pernah diimpor (dead code).")
	fmt.Println("")
	fmt.Println("Usage:")
	fmt.Println("  go run scripts/dev/find-deadcode.go [-help]")
	fmt.Println("")
	fmt.Println("Flag:")
	fmt.Println("  -help   Tampilkan bantuan ini dan keluar.")
	fmt.Println("")
	fmt.Println("Deskripsi:")
	fmt.Println("  Melindungi semua file di src/ (kecuali *.d.ts), lalu menandai file yang")
	fmt.Println("  terjangkau melalui impor statis/dinamis dari titik entri src/main.ts dan")
	fmt.Println("  src/router/index.ts. File yang tidak terjangkau dan bukan barrel")
	fmt.Println("  (index.ts/index.vue/index.js/index.mjs) dilaporkan sebagai dead code.")
	fmt.Println("")
	fmt.Println("Hasil:")
	fmt.Println("  Daftar file dead code (relatif ke root repo), plus daftar impor specifier")
	fmt.Println("  yang tidak dapat di-resolusi. Ini adalah heuristik — verifikasi sebelum")
	fmt.Println("  menghapus.")
}
