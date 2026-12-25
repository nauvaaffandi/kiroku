package main

import (
	"bufio"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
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

func skipSpacesAndCommas(s string, i int) int {
	for i < len(s) && (isSpace(s[i]) || s[i] == ',') {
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

func readKey(s string, i int) (string, int) {
	i = skipSpaces(s, i)
	if i >= len(s) {
		return "", i
	}
	if s[i] == '\'' || s[i] == '"' || s[i] == '`' {
		start := i + 1
		end := readQuoted(s, i)
		return s[start : end-1], end
	}
	start := i
	for i < len(s) && isIdentChar(s[i]) {
		i++
	}
	return s[start:i], i
}

func stripComments(s string) string {
	var b strings.Builder
	i := 0
	for i < len(s) {
		ch := s[i]
		// Inside a string literal: copy verbatim, no comment stripping so
		// that "https://..." style slashes are not mistaken for comments.
		if ch == '\'' || ch == '"' || ch == '`' {
			b.WriteByte(ch)
			i++
			for i < len(s) {
				b.WriteByte(s[i])
				if s[i] == '\\' && i+1 < len(s) {
					i++
					b.WriteByte(s[i])
					i++
					continue
				}
				if s[i] == ch {
					i++
					break
				}
				i++
			}
			continue
		}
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
		b.WriteByte(ch)
		i++
	}
	return b.String()
}

func parseDefinedKeys(path string) (map[string]bool, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	content := string(data)

	marker := "export default {"
	idx := strings.Index(content, marker)
	if idx < 0 {
		return nil, fmt.Errorf("export default { not found in %s", path)
	}
	i := idx + len(marker)
	depth := 1
	pathStack := []string{}
	defined := map[string]bool{}

	for i < len(content) {
		i = skipSpacesAndCommas(content, i)
		if i >= len(content) {
			break
		}
		ch := content[i]
		if ch == '}' {
			depth--
			i++
			if depth == 0 {
				break
			}
			if len(pathStack) > 0 {
				pathStack = pathStack[:len(pathStack)-1]
			}
			continue
		}
		if ch == '{' {
			depth++
			i++
			pathStack = append(pathStack, "")
			continue
		}
		key, ni := readKey(content, i)
		if key == "" {
			i++
			continue
		}
		i = ni
		i = skipSpaces(content, i)
		if i >= len(content) || content[i] != ':' {
			continue
		}
		i++ // skip ':'
		i = skipSpaces(content, i)
		if i >= len(content) {
			break
		}
		ch2 := content[i]
		if ch2 == '{' {
			pathStack = append(pathStack, key)
			depth++
			i++
			continue
		}
		if ch2 == '\'' || ch2 == '"' || ch2 == '`' {
			ni := readQuoted(content, i)
			fullKey := strings.Join(append(pathStack, key), ".")
			defined[fullKey] = true
			i = ni
			continue
		}
		i++
	}

	return defined, nil
}

func scanUsageKeys(path string) (map[string]bool, []string, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, nil, err
	}
	content := stripComments(string(data))
	literals := map[string]bool{}
	dynamicPrefixes := []string{}

	// Antrian string yang akan discan untuk menemukan quote bertingkat
	// (nested quote). Contoh: t('key') di dalam :attr="..." HTML attribute
	// menghasilkan literal luar "t('key')" yang kemudian di-scan kembali
	// untuk menangkap 'key' di dalamnya.
	type scanItem struct {
		s        string
		topLevel bool
	}
	queue := []scanItem{{s: content, topLevel: true}}
	for len(queue) > 0 {
		item := queue[0]
		queue = queue[1:]
		cur := item.s
		i := 0
		for i < len(cur) {
			next := -1
			var quote byte
			for j := i; j < len(cur); j++ {
				if cur[j] == '\'' || cur[j] == '"' || cur[j] == '`' {
					next = j
					quote = cur[j]
					break
				}
			}
			if next < 0 {
				break
			}
			end := readQuoted(cur, next)
			// Guard: quote tanpa pasang penutup (unterminated, misal quote
			// adalah karakter terakhir) akan menghasilkan end <= next+1,
			// yang memanic slice cur[next+1:end-1]. Lewati kasus itu.
			if end <= next+1 {
				i++
				continue
			}
			literal := cur[next+1 : end-1]
			if literal != "" {
				literals[literal] = true
				if item.topLevel && quote == '`' {
					if prefix := staticPrefixBeforeDynamic(literal); prefix != "" {
						dynamicPrefixes = append(dynamicPrefixes, prefix)
					}
				}
				queue = append(queue, scanItem{s: literal, topLevel: false})
			}
			i = end
		}
	}

	return literals, dynamicPrefixes, nil
}

// staticPrefixBeforeDynamic returns the leading static portion of a template
// literal before the first "${...}". e.g. "standardCategories.${id}" -> "standardCategories."
func staticPrefixBeforeDynamic(tmpl string) string {
	idx := strings.Index(tmpl, "${")
	if idx < 0 {
		return ""
	}
	return tmpl[:idx]
}

// scanTemplatePrefixes scans all backtick template literals in the file and
// returns the static prefix before the first "${" for each one. This catches
// dynamic i18n lookups like `t(\`standardCategories.${id}\`)` or
// `const key = \`standardCategories.${category.id}\`; t(key)`.
func scanTemplatePrefixes(path string) ([]string, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	content := stripComments(string(data))
	var prefixes []string
	i := 0
	for i < len(content) {
		idx := strings.IndexByte(content[i:], '`')
		if idx < 0 {
			break
		}
		i += idx + 1 // position after opening backtick
		if i >= len(content) {
			break
		}
		start := i
		end := readQuotedBacktick(content, i)
		tmpl := content[start : end-1]
		if prefix := staticPrefixBeforeDynamic(tmpl); prefix != "" {
			prefixes = append(prefixes, prefix)
		}
		i = end
	}
	return prefixes, nil
}

// readQuotedBacktick reads a template literal starting at the opening backtick
// (position i points to the first char after the backtick) and returns the
// position just after the closing backtick.
func readQuotedBacktick(s string, i int) int {
	for i < len(s) {
		if s[i] == '\\' && i+1 < len(s) {
			i += 2
			continue
		}
		if s[i] == '`' {
			i++
			return i
		}
		i++
	}
	return i
}

func main() {
	for _, arg := range os.Args[1:] {
		if arg == "-help" {
			printI18nUnusedHelp()
			os.Exit(0)
		}
	}

	root, err := os.Getwd()
	if err != nil {
		fmt.Fprintf(os.Stderr, "failed to get working directory: %v\n", err)
		os.Exit(1)
	}

	srcDir := filepath.Join(root, "src")
	enFile := filepath.Join(srcDir, "locales", "language", "en.ts")

	defined, err := parseDefinedKeys(enFile)
	if err != nil {
		fmt.Fprintf(os.Stderr, "failed to parse defined keys: %v\n", err)
		os.Exit(1)
	}

	exts := map[string]bool{".ts": true, ".vue": true, ".js": true, ".jsx": true, ".tsx": true, ".mjs": true}
	used := map[string]bool{}
	dynamicPrefixes := []string{}

	err = filepath.WalkDir(srcDir, func(path string, entry os.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if entry.IsDir() {
			return nil
		}
		if strings.HasSuffix(path, ".d.ts") {
			return nil
		}
		if !exts[filepath.Ext(path)] {
			return nil
		}
		fileUsed, filePrefixes, err := scanUsageKeys(path)
		if err != nil {
			fmt.Fprintf(os.Stderr, "failed to scan %s: %v\n", path, err)
			return nil
		}
		for k := range fileUsed {
			used[k] = true
		}
		dynamicPrefixes = append(dynamicPrefixes, filePrefixes...)

		fileTmplPrefixes, err := scanTemplatePrefixes(path)
		if err != nil {
			fmt.Fprintf(os.Stderr, "failed to scan template literals in %s: %v\n", path, err)
			return nil
		}
		dynamicPrefixes = append(dynamicPrefixes, fileTmplPrefixes...)
		return nil
	})
	if err != nil {
		fmt.Fprintf(os.Stderr, "failed to walk src: %v\n", err)
		os.Exit(1)
	}

	// keys accessed via dynamic template literal (e.g. standardCategories.${id})
	// are considered used if their defined key starts with any detected prefix.
	for k := range defined {
		for _, p := range dynamicPrefixes {
			if strings.HasPrefix(k, p) {
				used[k] = true
				break
			}
		}
	}

	var unused []string
	for k := range defined {
		if !used[k] {
			unused = append(unused, k)
		}
	}
	sort.Strings(unused)

	w := bufio.NewWriter(os.Stdout)
	for _, k := range unused {
		fmt.Fprintln(w, k)
	}
	w.Flush()
}

func printI18nUnusedHelp() {
	fmt.Println("I18N-UNUSED — cari kunci i18n yang didefinisikan tetapi tidak digunakan.")
	fmt.Println("")
	fmt.Println("Usage:")
	fmt.Println("  go run scripts/dev/i18n/unused.go [-help]")
	fmt.Println("")
	fmt.Println("Flag:")
	fmt.Println("  -help   Tampilkan bantuan ini dan keluar.")
	fmt.Println("")
	fmt.Println("Deskripsi:")
	fmt.Println("  Membaca kunci yang didefinisikan di src/locales/language/en.ts, lalu")
	fmt.Println("  memindai semua berkas .ts/.vue/.js di src/ untuk menemukan pemakaian")
	fmt.Println("  t('kunci'). Kunci yang tidak pernah digunakan dicetak ke stdout.")
}
