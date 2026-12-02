package main

import (
	"bufio"
	"fmt"
	"os"
	"path/filepath"
	"sort"
	"strings"
)

const maxLines = 400

var skipDirs = map[string]bool{
	"node_modules": true,
	".git":         true,
	"data":         true,
	".vite":        true,
	"dist":         true,
}

var skipExt = map[string]bool{
	".db":   true,
	".sqlite": true,
	".lock": true,
	".sum":  true,
	".png":  true,
	".jpg":  true,
	".jpeg": true,
	".gif":  true,
	".webp": true,
	".svg":  true,
	".ico":  true,
	".ttf":  true,
	".woff": true,
	".woff2": true,
	".eot":  true,
	".zip":  true,
	".tar":  true,
	".gz":   true,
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

func main() {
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
		fmt.Fprintf(os.Stderr, "failed to walk root: %v\n", err)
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
