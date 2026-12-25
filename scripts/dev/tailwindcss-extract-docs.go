package main

import (
    "bufio"
    "fmt"
    "io/fs"
    "os"
    "path/filepath"
    "regexp"
    "strings"
)

func extractApiTable(content string) []string {
    scanner := bufio.NewScanner(strings.NewReader(content))
    var result []string

    inImports := true
    inApiTable := false
    foundApiTable := false

    for scanner.Scan() {
        line := scanner.Text()
        trimmed := strings.TrimSpace(line)

        if inImports {
            if strings.HasPrefix(trimmed, "import ") {
                continue
            }

            inImports = false
        }

        if !foundApiTable {
            if !inApiTable && strings.Contains(trimmed, "<ApiTable") {
                inApiTable = true
                foundApiTable = true
            }

            if !inApiTable {
                continue
            }
        }

        result = append(result, line)

        if inApiTable && strings.Contains(trimmed, "/>") {
            break
        }
    }

    return result
}

func extractHexColors(content string) []string {
    var result []string

    start := strings.Index(content, "const hexColors = {")
    if start == -1 {
        return result
    }

    content = content[start:]

    braceCount := 0
    started := false

    scanner := bufio.NewScanner(strings.NewReader(content))

    for scanner.Scan() {
        line := strings.TrimSpace(scanner.Text())

        for _, char := range line {
            if char == '{' {
                braceCount++
                started = true
            } else if char == '}' {
                braceCount--
            }
        }

        if !started {
            continue
        }

        if strings.Contains(line, ": {") && !strings.HasPrefix(line, "const ") {
            color := strings.TrimSpace(strings.TrimSuffix(line, ": {"))
            result = append(result, "### "+color)
            continue
        }

        matches := regexp.MustCompile(`(\d+):\s*"(#[0-9a-fA-F]{6})"`).FindStringSubmatch(line)

        if len(matches) == 3 {
            result = append(result, "- `"+matches[1]+"`: `"+matches[2]+"`")
        }

        if started && braceCount == 0 {
            break
        }
    }

    return result
}

func main() {
    for _, arg := range os.Args[1:] {
        if arg == "-help" {
            printTailwindcssExtractDocsHelp()
            os.Exit(0)
        }
    }

    root, err := os.Getwd()
    if err != nil {
        fmt.Fprintf(os.Stderr, "Failed to get working directory: %v\n", err)
        os.Exit(1)
    }

    docsDir := filepath.Join(root, ".working", "tailwindcss")
    outputFile := filepath.Join(root, ".docs", "tailwindcss.md")

    if err := os.MkdirAll(filepath.Dir(outputFile), 0755); err != nil {
        fmt.Fprintf(os.Stderr, "Failed to create output directory: %v\n", err)
        os.Exit(1)
    }

    output, err := os.Create(outputFile)
    if err != nil {
        fmt.Fprintf(os.Stderr, "Failed to create output: %v\n", err)
        os.Exit(1)
    }
    defer output.Close()

    writer := bufio.NewWriter(output)

    _, err = writer.WriteString(`# Tailwind CSS Utilities Reference

This document contains Tailwind CSS utility classes, their equivalent plain CSS declarations, and color palette definitions extracted directly from the official Tailwind CSS documentation source.

Use this reference to identify utility syntax, understand its equivalent CSS declaration, and access available color palette definitions.

`)

    if err != nil {
        fmt.Fprintf(os.Stderr, "Failed to write description: %v\n", err)
        os.Exit(1)
    }

    fileCount := 0
    lineCount := 0
    colorFileCount := 0

    err = filepath.WalkDir(docsDir, func(path string, entry fs.DirEntry, walkErr error) error {
        if walkErr != nil {
            return walkErr
        }

        if entry.IsDir() {
            return nil
        }

        ext := filepath.Ext(path)

        content, err := os.ReadFile(path)
        if err != nil {
            return err
        }

        relativePath, err := filepath.Rel(docsDir, path)
        if err != nil {
            return err
        }

        relativePath = filepath.ToSlash(relativePath)

        if ext == ".mdx" {
            rows := extractApiTable(string(content))
            if len(rows) == 0 {
                return nil
            }

            filename := strings.TrimSuffix(relativePath, ".mdx")

            if _, err := fmt.Fprintf(writer, "## %s\n\n```tsx\n", filename); err != nil {
                return err
            }

            for _, line := range rows {
                if _, err := fmt.Fprintln(writer, line); err != nil {
                    return err
                }
            }

            if _, err := fmt.Fprintln(writer, "```\n"); err != nil {
                return err
            }

            fileCount++
            lineCount += len(rows)
        }

        if ext == ".tsx" && filepath.Base(path) == "color.tsx" {
            colors := extractHexColors(string(content))
            if len(colors) == 0 {
                return nil
            }

            if _, err := fmt.Fprintf(writer, "## Color Palette\n\n### Source: `%s`\n\n", relativePath); err != nil {
                return err
            }

            for _, color := range colors {
                if _, err := fmt.Fprintln(writer, color); err != nil {
                    return err
                }
            }

            if _, err := fmt.Fprintln(writer, ""); err != nil {
                return err
            }

            colorFileCount++
            lineCount += len(colors)
        }

        return nil
    })

    if err != nil {
        fmt.Fprintf(os.Stderr, "Failed to scan source files: %v\n", err)
        os.Exit(1)
    }

    if err := writer.Flush(); err != nil {
        fmt.Fprintf(os.Stderr, "Failed to write output: %v\n", err)
        os.Exit(1)
    }

    fmt.Println("Extraction completed")
    fmt.Printf("MDX files processed: %d\n", fileCount)
    fmt.Printf("Color files processed: %d\n", colorFileCount)
    fmt.Printf("Rows extracted: %d\n", lineCount)
    fmt.Printf("Output: %s\n", outputFile)
}

func printTailwindcssExtractDocsHelp() {
    fmt.Println("TAILWINDCSS-EXTRACT-DOCS — ekstrak referensi utilitas Tailwind CSS dari .working/tailwindcss/ ke .docs/tailwindcss.md.")
    fmt.Println("")
    fmt.Println("Usage:")
    fmt.Println("  go run scripts/dev/tailwindcss-extract-docs.go [-help]")
    fmt.Println("")
    fmt.Println("Flag:")
    fmt.Println("  -help   Tampilkan bantuan ini dan keluar.")
    fmt.Println("")
    fmt.Println("Deskripsi:")
    fmt.Println("  Membaca berkas .mdx di .working/tailwindcss/ yang berisi <ApiTable>,")
    fmt.Println("  lalu mengekstrak baris utilitas beserta deklarasi CSS setara. Berkas")
    fmt.Println("  color.tsx diekstrak untuk palet warna. Hasil ditulis ke")
    fmt.Println("  .docs/tailwindcss.md.")
}


