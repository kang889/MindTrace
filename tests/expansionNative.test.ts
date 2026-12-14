import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { expect, it } from 'vitest'

it.skipIf(!process.env.MINDTRACE_CXX)('E66–E68 runs the authored expansion fixtures as native C++17', () => {
  const compiler = process.env.MINDTRACE_CXX!
  const directory = mkdtempSync(join(tmpdir(), 'mindtrace-expansion-'))
  const binary = join(directory, 'oracles.exe')
  const source = resolve('tests/fixtures/expansion.cpp')
  const msvc = /(?:^|[\\/])cl(?:\.exe)?$/i.test(compiler)
  try {
    execFileSync(compiler, msvc
      ? ['/nologo', '/std:c++17', '/EHsc', '/W4', source, `/Fe:${binary}`]
      : ['-std=c++17', '-Wall', '-Wextra', '-pedantic', source, '-o', binary], { cwd: directory })
    expect(execFileSync(binary, { encoding: 'utf-8' })).toContain('C++ traces passed.')
  } finally { rmSync(directory, { recursive: true, force: true }) }
})
