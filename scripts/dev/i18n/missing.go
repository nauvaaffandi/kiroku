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

func skipSpacesAndCommas(s string, i int) int {
	for i < len(s) && (isSpace(s[i]) || s[i] == ',') {
		i++
	}
	return i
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

type usage struct {
	key  string
	file string
	line int
}

func scanUsageKeys(path string) ([]usage, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	content := stripComments(string(data))
	lines := strings.Split(content, "\n")
	var result []usage
	for ln, line := range lines {
		i := 0
		for i < len(line) {
			idx := strings.Index(line[i:], "t(")
			if idx < 0 {
				break
			}
			startIdx := i + idx
			if startIdx > 0 && isIdentChar(line[startIdx-1]) {
				i = startIdx + 2
				continue
			}
			i = startIdx + 2
			i = skipSpaces(line, i)
			if i >= len(line) {
				break
			}
			if line[i] == '\'' || line[i] == '"' || line[i] == '`' {
				start := i + 1
				end := readQuoted(line, i)
				key := strings.TrimSpace(line[start : end-1])
				if key != "" {
					result = append(result, usage{key: key, file: path, line: ln + 1})
				}
				i = end
				continue
			}
			i++
		}
	}
	return result, nil
}

func main() {
	for _, arg := range os.Args[1:] {
		if arg == "-help" {
			printI18nMissingHelp()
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

	type flatUsage struct {
		key  string
		file string
		line int
	}
	var allUsed []flatUsage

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
		usages, err := scanUsageKeys(path)
		if err != nil {
			fmt.Fprintf(os.Stderr, "failed to scan %s: %v\n", path, err)
			return nil
		}
		for _, u := range usages {
			allUsed = append(allUsed, flatUsage{key: u.key, file: u.file, line: u.line})
		}
		return nil
	})
	if err != nil {
		fmt.Fprintf(os.Stderr, "failed to walk src: %v\n", err)
		os.Exit(1)
	}

	var missing []flatUsage
	for _, u := range allUsed {
		if !defined[u.key] {
			rel, _ := filepath.Rel(root, u.file)
			missing = append(missing, flatUsage{key: u.key, file: rel, line: u.line})
		}
	}

	sort.Slice(missing, func(i, j int) bool {
		if missing[i].file != missing[j].file {
			return missing[i].file < missing[j].file
		}
		if missing[i].line != missing[j].line {
			return missing[i].line < missing[j].line
		}
		return missing[i].key < missing[j].key
	})

	w := bufio.NewWriter(os.Stdout)
	for _, m := range missing {
		fmt.Fprintf(w, "%s in %s line:%d\n", m.key, m.file, m.line)
	}
	w.Flush()
}

func printI18nMissingHelp() {
	fmt.Println("I18N-MISSING — cari kunci i18n yang digunakan tetapi belum didefinisikan.")
	fmt.Println("")
	fmt.Println("Usage:")
	fmt.Println("  go run scripts/dev/i18n/missing.go [-help]")
	fmt.Println("")
	fmt.Println("Flag:")
	fmt.Println("  -help   Tampilkan bantuan ini dan keluar.")
	fmt.Println("")
	fmt.Println("Deskripsi:")
	fmt.Println("  Memindai pemakaian t('kunci') di seluruh src/ dan membandingkannya dengan")
	fmt.Println("  kunci yang didefinisikan di src/locales/language/en.ts. Kunci yang")
	fmt.Println("  digunakan tetapi belum didefinisikan dicetak dengan berkas dan barisnya.")
}
