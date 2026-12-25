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

type locale struct {
	name string
	keys map[string]bool
}

func main() {
	for _, arg := range os.Args[1:] {
		if arg == "-help" {
			printI18nInconsistentHelp()
			os.Exit(0)
		}
	}

	root, err := os.Getwd()
	if err != nil {
		fmt.Fprintf(os.Stderr, "failed to get working directory: %v\n", err)
		os.Exit(1)
	}

	langDir := filepath.Join(root, "src", "locales", "language")
	entries, err := os.ReadDir(langDir)
	if err != nil {
		fmt.Fprintf(os.Stderr, "failed to read locale dir %s: %v\n", langDir, err)
		os.Exit(1)
	}

	var files []string
	for _, e := range entries {
		if e.IsDir() {
			continue
		}
		if filepath.Ext(e.Name()) != ".ts" {
			continue
		}
		files = append(files, filepath.Join(langDir, e.Name()))
	}
	sort.Strings(files)
	if len(files) == 0 {
		fmt.Fprintf(os.Stderr, "no locale files found in %s\n", langDir)
		os.Exit(1)
	}

	var locales []locale
	allKeys := map[string]bool{}
	var names []string
	for _, f := range files {
		defined, err := parseDefinedKeys(f)
		if err != nil {
			fmt.Fprintf(os.Stderr, "failed to parse %s: %v\n", f, err)
			os.Exit(1)
		}
		name := filepath.Base(f)
		locales = append(locales, locale{name: name, keys: defined})
		names = append(names, name)
		for k := range defined {
			allKeys[k] = true
		}
	}

	w := bufio.NewWriter(os.Stdout)
	fmt.Fprintf(w, "i18n locale consistency check\n")
	fmt.Fprintf(w, "locales: %s\n\n", strings.Join(names, ", "))

	inconsistent := false
	totalMissing := 0
	sortedKeys := make([]string, 0, len(allKeys))
	for k := range allKeys {
		sortedKeys = append(sortedKeys, k)
	}
	sort.Strings(sortedKeys)

	for _, loc := range locales {
		var missing []string
		for _, k := range sortedKeys {
			if !loc.keys[k] {
				missing = append(missing, k)
			}
		}
		if len(missing) == 0 {
			continue
		}
		inconsistent = true
		totalMissing += len(missing)
		fmt.Fprintf(w, "%s (missing %d key%s):\n", loc.name, len(missing), plural(len(missing)))
		for _, k := range missing {
			var present []string
			for _, o := range locales {
				if o.name == loc.name {
					continue
				}
				if o.keys[k] {
					present = append(present, o.name)
				}
			}
			sort.Strings(present)
			fmt.Fprintf(w, "  %-44s [present in: %s]\n", k, strings.Join(present, ", "))
		}
		fmt.Fprintf(w, "\n")
	}

	if inconsistent {
		fmt.Fprintf(w, "total missing keys across locales: %d\n", totalMissing)
		w.Flush()
		os.Exit(1)
	}
	fmt.Fprintf(w, "all locales are consistent (same keys defined).\n")
	w.Flush()
}

func printI18nInconsistentHelp() {
	fmt.Println("I18N-INCONSISTENT — cek konsistensi kunci i18n antar berkas locale.")
	fmt.Println("")
	fmt.Println("Usage:")
	fmt.Println("  go run scripts/dev/i18n/inconsistent.go [-help]")
	fmt.Println("")
	fmt.Println("Flag:")
	fmt.Println("  -help   Tampilkan bantuan ini dan keluar.")
	fmt.Println("")
	fmt.Println("Deskripsi:")
	fmt.Println("  Membandingkan kunci yang didefinisikan di semua berkas locale di")
	fmt.Println("  src/locales/language/ (en.ts, ja.ts, id.ts). Melaporkan kunci yang")
	fmt.Println("  hilang di salah satu locale dan keluar dengan kode 1 jika ada")
	fmt.Println("  ketidakkonsistenan.")
}

func plural(n int) string {
	if n == 1 {
		return ""
	}
	return "s"
}
