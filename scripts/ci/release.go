package main

import (
	"bytes"
	"encoding/json"
	"fmt"
	"io"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"strconv"
	"strings"
)

var (
	rootDir          string
	packageJSONPath  string
	gradlePath       string
	gradleRelPath    string
	versionRe        = regexp.MustCompile(`^v\d+\.\d+\.\d+$`)
	gradleCodeRe     = regexp.MustCompile(`(versionCode\s*=?\s*)(\d+)`)
	gradleNameRe     = regexp.MustCompile(`(versionName\s*=?\s*)"([^"]*)"`)
)

func main() {
	if len(os.Args) < 2 {
		fmt.Fprintln(os.Stderr, "Usage: go run scripts/ci/release.go vMAJOR.MINOR.PATCH")
		os.Exit(1)
	}

	tag := os.Args[1]

	if !versionRe.MatchString(tag) {
		fmt.Fprintf(os.Stderr, "Invalid version format: %s (expected vMAJOR.MINOR.PATCH, e.g. v1.0.7)\n", tag)
		os.Exit(1)
	}

	version := strings.TrimPrefix(tag, "v")

	var err error
	rootDir, err = os.Getwd()
	if err != nil {
		fatal("Failed to get working directory: %v", err)
	}

	packageJSONPath = filepath.Join(rootDir, "package.json")
	gradlePath = filepath.Join(rootDir, "android", "app", "build.gradle")
	gradleRelPath = "android/app/build.gradle"

	validateGitRepository()
	validateBranchMain()
	validateHeadNotDetached()
	validateWorkingTreeClean()

	// Fetch remote-tracking refs so origin/main and remote tag checks
	// reflect the actual state of origin, not stale local caches.
	runGit("fetch", "origin")

	validateMainSyncedOrigin()
	validateTagNotExistsLocally(tag)
	validateTagNotExistsOnOrigin(tag)

	currentPkgVersion := readPackageJSONVersion()
	currentName, currentCode := readGradleVersions()

	if currentCode < 1 || currentCode >= 2100000000 {
		fatal("Invalid or maximum Android versionCode: %d", currentCode)
	}
	if currentPkgVersion == version {
		fatal("package.json version already %s, nothing to release", version)
	}

	originalPkgContent := readFile(packageJSONPath)
	originalGradleContent := readFile(gradlePath)

	newPkgContent := preparePackageJSONContent(version)
	newGradleContent := prepareGradleContent(version, currentCode+1)

	fmt.Println("Planned release changes:")
	fmt.Printf("  Tag: %s\n", tag)
	fmt.Printf("  package.json version: %s -> %s\n", currentPkgVersion, version)
	fmt.Printf("  versionName: %s -> %s\n", currentName, version)
	fmt.Printf("  versionCode: %d -> %d\n", currentCode, currentCode+1)
	fmt.Println("Files to stage: package.json, android/app/build.gradle")
	fmt.Println()

	if err := writeFileAtomic(packageJSONPath, newPkgContent); err != nil {
		fatal("Failed to write package.json: %v", err)
	}
	if err := writeFileAtomic(gradlePath, newGradleContent); err != nil {
		// Rollback: restore package.json to original if gradle write failed
		if rerr := writeFileAtomic(packageJSONPath, originalPkgContent); rerr != nil {
			fatal("Gradle write failed (%v) and rollback of package.json also failed (%v)", err, rerr)
		}
		fatal("Gradle write failed: %v", err)
	}

	if err := validateWrittenFiles(version, currentCode); err != nil {
		// Rollback both files if post-write validation fails
		if rerr := writeFileAtomic(packageJSONPath, originalPkgContent); rerr != nil {
			fatal("Post-write validation failed (%v) and rollback of package.json also failed (%v)", err, rerr)
		}
		if rerr := writeFileAtomic(gradlePath, originalGradleContent); rerr != nil {
			fatal("Post-write validation failed (%v) and rollback of gradle also failed (%v)", err, rerr)
		}
		fatal("Post-write validation failed: %v", err)
	}

	runGit("add", "package.json", gradleRelPath)
	runGit("commit", "-m", fmt.Sprintf("chore(release): %s", tag))
	runGit("tag", "-a", tag, "-m", fmt.Sprintf("Release %s", tag))
	runGit("push", "origin", "main", tag)

	fmt.Printf("Release %s complete. Commit and tag pushed to origin.\n", tag)
}

func fatal(format string, args ...any) {
	fmt.Fprintf(os.Stderr, "release: "+format+"\n", args...)
	os.Exit(1)
}

func runGit(args ...string) {
	cmd := exec.Command("git", args...)
	cmd.Dir = rootDir
	var out bytes.Buffer
	cmd.Stdout = &out
	cmd.Stderr = &out
	if err := cmd.Run(); err != nil {
		fatal("git %s failed: %v\n%s", strings.Join(args, " "), err, out.String())
	}
	fmt.Printf("> git %s\n", strings.Join(args, " "))
}

func gitOutput(args ...string) string {
	cmd := exec.Command("git", args...)
	cmd.Dir = rootDir
	var stdout, stderr bytes.Buffer
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr
	if err := cmd.Run(); err != nil {
		fatal("git %s failed: %v\n%s", strings.Join(args, " "), err, strings.TrimSpace(stderr.String()))
	}
	return strings.TrimSpace(stdout.String())
}

func validateGitRepository() {
	if _, err := os.Stat(packageJSONPath); err != nil {
		fatal("package.json not found at repository root: %s", packageJSONPath)
	}
	if _, err := os.Stat(gradlePath); err != nil {
		fatal("Gradle config not found: %s", gradlePath)
	}
	toplevel := gitOutput("rev-parse", "--show-toplevel")
	if toplevel != rootDir {
		fatal("Repository root mismatch: expected %s, got %s", rootDir, toplevel)
	}
}

func validateBranchMain() {
	branch := gitOutput("symbolic-ref", "--quiet", "--short", "HEAD")
	if branch != "main" {
		fatal("Current branch is '%s', expected 'main'", branch)
	}
}

func validateHeadNotDetached() {
	cmd := exec.Command("git", "symbolic-ref", "--quiet", "--short", "HEAD")
	cmd.Dir = rootDir
	cmd.Stdout = nil
	cmd.Stderr = nil
	if err := cmd.Run(); err != nil {
		fatal("HEAD is detached; checkout main before releasing")
	}
}

func validateWorkingTreeClean() {
	status := gitOutput("status", "--porcelain")
	if status != "" {
		fatal("Working tree is not clean. Commit or stash changes first:\n%s", status)
	}
}

func validateMainSyncedOrigin() {
	local := gitOutput("rev-parse", "main")
	remote := gitOutput("rev-parse", "origin/main")
	if local != remote {
		fatal("Local main is not synchronized with origin/main. Fetch/rebase manually first.")
	}
}

func validateTagNotExistsLocally(tag string) {
	out := gitOutput("tag", "-l", tag)
	if out != "" {
		fatal("Tag %s already exists locally", tag)
	}
}

func validateTagNotExistsOnOrigin(tag string) {
	out := gitOutput("ls-remote", "--tags", "origin", tag)
	if strings.TrimSpace(out) != "" {
		fatal("Tag %s already exists on origin", tag)
	}
}

func readPackageJSONVersion() string {
	var pkg struct {
		Version string `json:"version"`
	}
	if err := json.Unmarshal([]byte(readFile(packageJSONPath)), &pkg); err != nil {
		fatal("Failed to parse package.json: %v", err)
	}
	if pkg.Version == "" {
		fatal("Could not find version field in package.json")
	}
	return pkg.Version
}

func readGradleVersions() (string, int) {
	content := readFile(gradlePath)
	nameMatches := gradleNameRe.FindStringSubmatch(content)
	if len(nameMatches) < 3 {
		fatal("Could not find versionName in %s", gradlePath)
	}
	codeMatches := gradleCodeRe.FindStringSubmatch(content)
	if len(codeMatches) < 3 {
		fatal("Could not find versionCode in %s", gradlePath)
	}
	name := nameMatches[2]
	code, err := strconv.Atoi(codeMatches[2])
	if err != nil {
		fatal("Could not parse versionCode from: %s", codeMatches[0])
	}
	return name, code
}

func readFile(path string) string {
	content, err := os.ReadFile(path)
	if err != nil {
		fatal("Failed to read %s: %v", path, err)
	}
	return string(content)
}

func writeFileAtomic(path, content string) error {
	tmpPath := path + ".tmp"
	if err := os.WriteFile(tmpPath, []byte(content), 0644); err != nil {
		return err
	}
	if err := os.Rename(tmpPath, path); err != nil {
		os.Remove(tmpPath)
		return err
	}
	return nil
}

func validateWrittenFiles(version string, oldCode int) error {
	if err := validatePackageJSONVersion(version); err != nil {
		return err
	}
	if err := validateGradleVersions(version, oldCode); err != nil {
		return err
	}
	return nil
}

func validatePackageJSONVersion(expected string) error {
	var pkg struct {
		Version string `json:"version"`
	}
	if err := json.Unmarshal([]byte(readFile(packageJSONPath)), &pkg); err != nil {
		return fmt.Errorf("failed to parse package.json: %w", err)
	}
	if pkg.Version != expected {
		return fmt.Errorf("package.json version = %q, expected %q", pkg.Version, expected)
	}
	return nil
}

func validateGradleVersions(expectedName string, oldCode int) error {
	content := readFile(gradlePath)
	nameMatches := gradleNameRe.FindStringSubmatchIndex(content)
	if len(nameMatches) < 3 {
		return fmt.Errorf("could not find versionName in %s after write", gradlePath)
	}
	actualName := content[nameMatches[4]:nameMatches[5]]
	if actualName != expectedName {
		return fmt.Errorf("versionName = %q, expected %q", actualName, expectedName)
	}

	codeMatches := gradleCodeRe.FindStringSubmatchIndex(content)
	if len(codeMatches) < 3 {
		return fmt.Errorf("could not find versionCode in %s after write", gradlePath)
	}
	actualCodeStr := content[codeMatches[4]:codeMatches[5]]
	actualCode, err := strconv.Atoi(actualCodeStr)
	if err != nil {
		return fmt.Errorf("failed to parse versionCode %q: %w", actualCodeStr, err)
	}
	if actualCode != oldCode+1 {
		return fmt.Errorf("versionCode = %d, expected %d", actualCode, oldCode+1)
	}
	return nil
}

func preparePackageJSONContent(version string) string {
	content := readFile(packageJSONPath)
	start, end, err := findRootVersionValueSpan(content)
	if err != nil {
		fatal("Failed to locate root version field in package.json: %v", err)
	}
	newContent := content[:start] + strconv.Quote(version) + content[end:]
	if newContent == content {
		fatal("package.json version field not updated")
	}
	return newContent
}

// findRootVersionValueSpan returns the [start, end) byte span of the root-level
// "version" string value in a JSON document, using json.Decoder token offsets
// so that nested "version" keys (e.g. in dependencies) are never matched.
func findRootVersionValueSpan(content string) (int, int, error) {
	dec := json.NewDecoder(strings.NewReader(content))
	depth := 0
	expectKey := true

	for {
		t, err := dec.Token()
		if err == io.EOF {
			break
		}
		if err != nil {
			return 0, 0, err
		}

		switch tok := t.(type) {
		case json.Delim:
			switch tok {
			case '{', '[':
				depth++
				expectKey = true
			case '}', ']':
				depth--
				expectKey = false
			case ':':
				expectKey = false
			case ',':
				expectKey = true
			}
		case string:
			if depth == 1 && expectKey && tok == "version" {
				// Read and discard the colon delimiter, then the value token.
				if _, err := dec.Token(); err != nil {
					return 0, 0, err
				}
				valTok, err := dec.Token()
				if err != nil {
					return 0, 0, err
				}
				if _, ok := valTok.(string); !ok {
					return 0, 0, fmt.Errorf("version value is not a string")
				}
				end := int(dec.InputOffset())

				// Search backwards from end to find the opening quote of the value.
				start := end - 1
				for start >= 0 && content[start] != '"' {
					start--
				}
				if start < 0 {
					return 0, 0, fmt.Errorf("no opening quote found for version value")
				}
				return start, end, nil
			}
			expectKey = false
		default:
			expectKey = false
		}
	}

	return 0, 0, fmt.Errorf("root version field not found")
}

func prepareGradleContent(version string, code int) string {
	content := readFile(gradlePath)

	nameMatches := gradleNameRe.FindAllStringSubmatchIndex(content, -1)
	if len(nameMatches) != 1 {
		fatal("Expected exactly one versionName declaration in %s, found %d", gradlePath, len(nameMatches))
	}
	codeMatches := gradleCodeRe.FindAllStringSubmatchIndex(content, -1)
	if len(codeMatches) != 1 {
		fatal("Expected exactly one versionCode declaration in %s, found %d", gradlePath, len(codeMatches))
	}

	newContent := gradleNameRe.ReplaceAllString(content, fmt.Sprintf(`${1}"%s"`, version))
	newContent = gradleCodeRe.ReplaceAllString(newContent, fmt.Sprintf(`${1}%d`, code))
	if newContent == content {
		fatal("Gradle version fields not updated")
	}
	return newContent
}
