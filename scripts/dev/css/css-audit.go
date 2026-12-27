package main

import (
	"bufio"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
)

var (
	srcDir string
	skipDir = map[string]bool{
		"node_modules": true,
		".git":         true,
		"data":         true,
		".vite":        true,
		"dist":         true,
		"graphify-out": true,
	}

	// rawProp matches a CSS property declaration like "border-radius: var(--radius-lg);".
	rawProp = regexp.MustCompile(`^\s*([A-Za-z][\w-]*)\s*:`)

	// ignoredProps are raw CSS properties that are intentionally allowed even
	// outside @apply, e.g. animation-related properties used inside @keyframes
	// blocks where @apply cannot be used.
	ignoredProps = map[string]bool{
		"dark":          true,
		"focus-visible": true,
		"opacity":       true,
		"transform":     true,
	}

	// atRuleOpen matches an at-rule that opens a block: @keyframes, @media, @supports, etc.
	atRuleOpen = regexp.MustCompile(`^\s*@(keyframes|media|supports|container|layer|page|font-face|viewport)\b`)

	styleStart = regexp.MustCompile(`(?i)<style\b[^>]*>`)
	styleEnd   = regexp.MustCompile(`(?i)</style>`)
)

type finding struct {
	file string
	line int
	prop string
	text string
}

func main() {
	for _, arg := range os.Args[1:] {
		if arg == "-help" {
			printCssAuditHelp()
			os.Exit(0)
		}
	}

	fail := len(os.Args) > 1 && os.Args[1] == "--fail"

	root, err := os.Getwd()
	if err != nil {
		fmt.Fprintf(os.Stderr, "failed to get working directory: %v\n", err)
		os.Exit(1)
	}
	srcDir = filepath.Join(root, "src")

	var files []string
	err = filepath.WalkDir(srcDir, func(path string, entry os.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if entry.IsDir() {
			if skipDir[entry.Name()] {
				return filepath.SkipDir
			}
			return nil
		}
		if filepath.Ext(path) != ".vue" {
			return nil
		}
		files = append(files, path)
		return nil
	})
	if err != nil {
		fmt.Fprintf(os.Stderr, "failed to walk src: %v\n", err)
		os.Exit(1)
	}
	sort.Strings(files)

	var allFindings []finding
	scanned := 0
	for _, f := range files {
		scanned++
		finds, err := auditFile(f)
		if err != nil {
			fmt.Fprintf(os.Stderr, "failed to audit %s: %v\n", f, err)
			continue
		}
		allFindings = append(allFindings, finds...)
	}

	w := bufio.NewWriter(os.Stdout)
	defer w.Flush()

	fmt.Fprintln(w, "CSS AUDIT — raw CSS property detection in <style> blocks")
	fmt.Fprintf(w, "Scanned .vue files: %d\n", scanned)
	fmt.Fprintf(w, "Raw CSS findings:   %d\n", len(allFindings))
	fmt.Fprintln(w, "")

	if len(allFindings) == 0 {
		fmt.Fprintln(w, "No raw CSS properties detected. All styles use @apply (or allowed exceptions).")
		return
	}

	byFile := map[string][]finding{}
	for _, fd := range allFindings {
		byFile[fd.file] = append(byFile[fd.file], fd)
	}

	var fileNames []string
	for k := range byFile {
		fileNames = append(fileNames, k)
	}
	sort.Strings(fileNames)

	fmt.Fprintln(w, "Files using raw CSS (should use @apply or allowed exceptions):")
	fmt.Fprintln(w, "------------------------------------------------------------")
	for _, fn := range fileNames {
		rel, _ := filepath.Rel(root, fn)
		fmt.Fprintf(w, "\n%s (%d finding%s):\n", rel, len(byFile[fn]), plural(len(byFile[fn])))
		for _, fd := range byFile[fn] {
			fmt.Fprintf(w, "  line %d: %s  (property: %s)\n", fd.line, fd.text, fd.prop)
		}
	}
	fmt.Fprintln(w, "")
	fmt.Fprintln(w, "Allowed exceptions: @apply, @reference, @keyframes/@media/@supports blocks, clip-path, env(...).")
	fmt.Fprintln(w, "Usage: go run scripts/dev/css/css-audit.go [--fail]")

	if fail {
		os.Exit(1)
	}
}

func printCssAuditHelp() {
	fmt.Println("CSS-AUDIT — deteksi properti CSS mentah di blok <style> berkas .vue.")
	fmt.Println("")
	fmt.Println("Usage:")
	fmt.Println("  go run scripts/dev/css/css-audit.go [--fail] [-help]")
	fmt.Println("")
	fmt.Println("Flag:")
	fmt.Println("  --fail  Keluar dengan kode 1 jika ditemukan properti CSS mentah.")
	fmt.Println("  -help   Tampilkan bantuan ini dan keluar.")
	fmt.Println("")
	fmt.Println("Deskripsi:")
	fmt.Println("  Menelusuri semua berkas .vue di src/ dan mencari deklarasi properti CSS")
	fmt.Println("  mentah (bukan @apply) yang seharusnya ditulis dengan @apply sesuai")
	fmt.Println("  gaya proyek. Pengecualian: @apply, @reference, @keyframes/@media/@supports,")
	fmt.Println("  clip-path, dan env(...).")
}

func plural(n int) string {
	if n == 1 {
		return ""
	}
	return "s"
}

func auditFile(path string) ([]finding, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	lines := strings.Split(string(data), "\n")

	var findings []finding
	inStyle := false
	atDepth := 0
	inBlockComment := false

	for li, line := range lines {
		lineNum := li + 1
		trimmed := strings.TrimSpace(line)

		if !inStyle {
			if strings.Contains(trimmed, "<style") && styleStart.MatchString(trimmed) {
				inStyle = true
				atDepth = 0
				inBlockComment = false
			}
			continue
		}

		if strings.Contains(trimmed, "</style>") && styleEnd.MatchString(trimmed) {
			inStyle = false
			continue
		}

		cleaned, cont := stripLineComment(trimmed, &inBlockComment)
		trimmed = strings.TrimSpace(cleaned)
		if !cont {
			continue
		}
		if trimmed == "" {
			continue
		}

		// @apply and @reference are always OK (Tailwind way).
		if strings.HasPrefix(trimmed, "@apply") || strings.HasPrefix(trimmed, "@reference") {
			continue
		}

		// at-rule blocks (keyframes, media, supports, ...) are allowed — complex selectors.
		if atRuleOpen.MatchString(trimmed) {
			atDepth++
			continue
		}
		if strings.HasPrefix(trimmed, "@") {
			continue
		}

		wasInside := atDepth > 0
		closeBraces := strings.Count(trimmed, "}")
		if closeBraces > 0 && atDepth > 0 {
			atDepth -= closeBraces
			if atDepth < 0 {
				atDepth = 0
			}
		}
		if wasInside {
			continue
		}

		m := rawProp.FindStringSubmatch(trimmed)
		if len(m) != 2 {
			continue
		}
		prop := m[1]

		// Allowed exceptions.
		if prop == "clip-path" {
			continue
		}
		if ignoredProps[prop] {
			continue
		}
		if strings.Contains(trimmed, "env(") {
			continue
		}

		findings = append(findings, finding{
			file: path,
			line: lineNum,
			prop: prop,
			text: trimmed,
		})
	}

	return findings, nil
}

// stripLineComment removes // line comments and /* ... */ block comments from a single line.
// cont is false if the line is fully inside a block comment with nothing left to process.
func stripLineComment(line string, inBlockComment *bool) (string, bool) {
	var b strings.Builder
	i := 0
	for i < len(line) {
		if *inBlockComment {
			if i+1 < len(line) && line[i] == '*' && line[i+1] == '/' {
				*inBlockComment = false
				i += 2
				continue
			}
			i++
			continue
		}
		if i+1 < len(line) && line[i] == '/' && line[i+1] == '/' {
			break
		}
		if i+1 < len(line) && line[i] == '/' && line[i+1] == '*' {
			*inBlockComment = true
			i += 2
			continue
		}
		b.WriteByte(line[i])
		i++
	}
	return b.String(), !*inBlockComment || b.Len() > 0
}
