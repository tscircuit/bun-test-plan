import { expect, test } from "bun:test"
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs"
import { tmpdir } from "os"
import { join } from "path"
import { generateTestPlans } from "../src/generate-test-plan"

test("distributes files cumulatively across patterns, writes into cwd, and exits 0 on idle shards", () => {
  const tempRoot = mkdtempSync(join(tmpdir(), "bun-test-plan-"))
  try {
    mkdirSync(join(tempRoot, "tests", "unit"), { recursive: true })
    mkdirSync(join(tempRoot, "tests", "integration"), { recursive: true })
    mkdirSync(join(tempRoot, "tests", "e2e"), { recursive: true })
    writeFileSync(join(tempRoot, "tests", "unit", "a.test.ts"), "")
    writeFileSync(join(tempRoot, "tests", "integration", "b.test.ts"), "")
    writeFileSync(join(tempRoot, "tests", "e2e", "c.test.ts"), "")

    generateTestPlans(
      {
        nodeCount: 4,
        globPatterns: [
          "tests/unit/**/*.test.ts",
          "tests/integration/**/*.test.ts",
          "tests/**/*.test.ts",
        ],
      },
      tempRoot,
    )

    expect(
      readFileSync(
        join(tempRoot, ".bun-test-plan", "testplans", "testplan1.txt"),
        "utf8",
      ).replaceAll("\\", "/"),
    ).toBe("tests/unit/a.test.ts")
    expect(
      readFileSync(
        join(tempRoot, ".bun-test-plan", "testplans", "testplan2.txt"),
        "utf8",
      ).replaceAll("\\", "/"),
    ).toBe("tests/integration/b.test.ts")
    expect(
      readFileSync(
        join(tempRoot, ".bun-test-plan", "testplans", "testplan3.txt"),
        "utf8",
      ).replaceAll("\\", "/"),
    ).toBe("tests/e2e/c.test.ts")
    expect(
      readFileSync(
        join(tempRoot, ".bun-test-plan", "testplans", "testplan4.txt"),
        "utf8",
      ),
    ).toBe("")

    const node4Script = readFileSync(
      join(tempRoot, ".bun-test-plan", "scripts", "run-tests-node4.sh"),
      "utf8",
    )
    expect(node4Script).toContain("exit 0")
    expect(node4Script).toContain(
      'bun test "${test_files[@]}" --timeout 300000',
    )
  } finally {
    rmSync(tempRoot, { recursive: true, force: true })
  }
})
