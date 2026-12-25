package main

import (
	"bufio"
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
)

var maxLines = 400

// excludePatterns is a list of glob patterns (relative to repo root) whose
// matching files are skipped. Supports *, ?, and ** (any directories).
var excludePatterns = []string{
	"*/locales/**/*.ts",
}

var skipDirs = map[string]bool{
	"node_modules": true,
	".git":         true,
	"data":         true,
	".vite":        true,
	"dist":         true,
}

var skipExt = map[string]bool{
	".db":     true,
	".sqlite": true,
	".lock":   true,
	".sum":    true,
	".png":    true,
	".jpg":    true,
	".jpeg":   true,
	".gif":    true,
	".webp":   true,
	".svg":    true,
	".ico":    true,
	".ttf":    true,
	".woff":   true,
	".woff2":  true,
	".eot":    true,
	".zip":    true,
	".tar":    true,
	".gz":     true,
}

func countLines(path string) (int, error) {
	f, err := os.Open(path)
	if err != nil {
		return 0, err
	}
	defer f.Close()

	n := 0
	sc := bufio.NewScanner(f)
	sc.Buffer(make([]byte, 1024*1024), 1024*1024)
	for sc.Scan() {
		n++
	}
	if err := sc.Err(); err != nil {
		return 0, err
	}
	return n, nil
}

func matchString(pattern, s string) bool {
	i, j := 0, 0
	for i < len(pattern) {
		if pattern[i] == '*' {
			for i < len(pattern) && pattern[i] == '*' {
				i++
			}
			if i == len(pattern) {
				return true
			}
			for j <= len(s) {
				if matchString(pattern[i:], s[j:]) {
					return true
				}
				j++
			}
			return false
		}
		if j >= len(s) {
			return false
		}
		if pattern[i] == '?' {
			i++
			j++
			continue
		}
		if pattern[i] != s[j] {
			return false
		}
		i++
		j++
	}
	return j == len(s)
}

func matchSeg(pattern, seg string) bool {
	return matchString(pattern, seg)
}

func matchSegs(pSegs, nSegs []string) bool {
	if len(pSegs) == 0 {
		return len(nSegs) == 0
	}
	p := pSegs[0]
	if p == "**" {
		for i := 0; i <= len(nSegs); i++ {
			if matchSegs(pSegs[1:], nSegs[i:]) {
				return true
			}
		}
		return false
	}
	if len(nSegs) == 0 {
		return false
	}
	if matchSeg(p, nSegs[0]) {
		return matchSegs(pSegs[1:], nSegs[1:])
	}
	return false
}

func matchPattern(pattern, name string) bool {
	return matchSegs(strings.Split(pattern, "/"), strings.Split(name, "/"))
}

func isExcluded(rel string) bool {
	for _, pat := range excludePatterns {
		if matchPattern(pat, rel) {
			return true
		}
	}
	return false
}

func main() {
	for _, arg := range os.Args[1:] {
		if arg == "-help" {
			printLargeFilesHelp()
			os.Exit(0)
		}
	}

	flag.IntVar(&maxLines, "max-lines", 400, "minimum line count to report (files exceeding this are printed)")
	flag.Parse()

	fmt.Println("Usage:")
	fmt.Println("  go run scripts/dev/large-files.go [-max-lines N]")
	fmt.Println("")
	fmt.Println("Description:")
	fmt.Println("  Walks src/ recursively and prints every file whose line count exceeds N.")
	fmt.Println("  Output: <path>\\t<lines>, sorted by line count descending.")
	fmt.Println("")
	fmt.Println("Flags:")
	fmt.Println("  -max-lines N   threshold; default 400")
	fmt.Println("")
	fmt.Println("Exclusions (via var excludePatterns):")
	for _, pat := range excludePatterns {
		fmt.Printf("    - %s\n", pat)
	}
	fmt.Println("")
	fmt.Println("Files over threshold:")
	fmt.Println("-----------------------")

	root, err := os.Getwd()
	if err != nil {
		fmt.Fprintf(os.Stderr, "failed to get working directory: %v\n", err)
		os.Exit(1)
	}

	srcDir := filepath.Join(root, "src")

	type result struct {
		path  string
		lines int
	}
	var over []result

	err = filepath.WalkDir(srcDir, func(path string, entry os.DirEntry, walkErr error) error {
		if walkErr != nil {
			return walkErr
		}
		if entry.IsDir() {
			if skipDirs[entry.Name()] {
				return filepath.SkipDir
			}
			return nil
		}
		ext := filepath.Ext(path)
		if skipExt[ext] {
			return nil
		}
		name := strings.ToLower(filepath.Base(path))
		if strings.HasPrefix(name, ".") {
			return nil
		}
		rel, err := filepath.Rel(root, path)
		if err != nil {
			fmt.Fprintf(os.Stderr, "failed to rel %s: %v\n", path, err)
			return nil
		}
		if isExcluded(filepath.ToSlash(rel)) {
			return nil
		}
		lines, err := countLines(path)
		if err != nil {
			fmt.Fprintf(os.Stderr, "failed to count lines in %s: %v\n", path, err)
			return nil
		}
		if lines > maxLines {
			over = append(over, result{path: path, lines: lines})
		}
		return nil
	})
	if err != nil {
		fmt.Fprintf(os.Stderr, "failed to walk src: %v\n", err)
		os.Exit(1)
	}

	sort.Slice(over, func(i, j int) bool {
		if over[i].lines != over[j].lines {
			return over[i].lines > over[j].lines
		}
		return over[i].path < over[j].path
	})

	w := bufio.NewWriter(os.Stdout)
	defer w.Flush()
	for _, r := range over {
		fmt.Fprintf(w, "%s\t%d\n", r.path, r.lines)
	}
}

func printLargeFilesHelp() {
	fmt.Println("LARGE-FILES — cari berkas di src/ yang melebihi batas jumlah baris.")
	fmt.Println("")
	fmt.Println("Usage:")
	fmt.Println("  go run scripts/dev/large-files.go [-max-lines N] [-help]")
	fmt.Println("")
	fmt.Println("Flag:")
	fmt.Println("  -max-lines N  Ambang batas jumlah baris; default 400. Berkas yang")
	fmt.Println("                melebihi dicetak.")
	fmt.Println("  -help       Tampilkan bantuan ini dan keluar.")
	fmt.Println("")
	fmt.Println("Deskripsi:")
	fmt.Println("  Menelusuri src/ secara rekursif (kecuali node_modules, .git, data,")
	fmt.Println("  .vite, dist, dan berkas biner/eksponen), menghitung jumlah baris")
	fmt.Println("  setiap berkas, lalu mencetak berkas yang melebihi ambang batas,")
	fmt.Println("  diurutkan menurun menurut jumlah baris. Format keluaran: <path>\\t<lines>.")
}
