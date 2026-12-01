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

func scanUsageKeys(path string) (map[string]bool, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	content := stripComments(string(data))
	used := map[string]bool{}
	i := 0
	for i < len(content) {
		idx := strings.Index(content[i:], "t(")
		if idx < 0 {
			break
		}
		i += idx + 2
		i = skipSpaces(content, i)
		if i >= len(content) {
			break
		}
		if content[i] == '\'' || content[i] == '"' || content[i] == '`' {
			start := i + 1
			end := readQuoted(content, i)
			key := strings.TrimSpace(content[start : end-1])
			if key != "" {
				used[key] = true
			}
			i = end
			continue
		}
	}
	return used, nil
}

func main() {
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
		fileUsed, err := scanUsageKeys(path)
		if err != nil {
			fmt.Fprintf(os.Stderr, "failed to scan %s: %v\n", path, err)
			return nil
		}
		for k := range fileUsed {
			used[k] = true
		}
		return nil
		})
	if err != nil {
		fmt.Fprintf(os.Stderr, "failed to walk src: %v\n", err)
		os.Exit(1)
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
