export type LanguageId =
  | 'html'
  | 'css'
  | 'javascript'
  | 'typescript'
  | 'python'
  | 'java'
  | 'cpp'
  | 'c'
  | 'go'
  | 'rust'
  | 'php'
  | 'ruby'
  | 'sql'
  | 'bash';

export type RuntimeKind = 'preview' | 'sandbox' | 'ai';

export interface LanguageConfig {
  id: LanguageId;
  name: string;
  shortLabel: string;
  extension: string;
  runtime: RuntimeKind;
  runtimeLabel: string;
  neonColor: string;
  tagline: string;
  starterCode: string;
}

export const LANGUAGES: LanguageConfig[] = [
  {
    id: 'html',
    name: 'HTML / CSS / JS',
    shortLabel: 'HTML',
    extension: 'html',
    runtime: 'preview',
    runtimeLabel: 'Live Preview',
    neonColor: '#ff2b3a',
    tagline: 'Interactive webpages & glowing UI effects',
    starterCode: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh;
      display: grid;
      place-items: center;
      background: radial-gradient(circle at 50% 35%, #240408, #060608 68%);
      font-family: 'Segoe UI', system-ui, sans-serif;
      color: #f5f5f7;
      overflow: hidden;
    }
    .card {
      position: relative;
      width: min(440px, 90vw);
      padding: 36px 32px;
      background: rgba(12, 12, 16, 0.92);
      border: 1px solid #ff1f2d;
      box-shadow: 0 0 38px rgba(224, 17, 31, 0.42), inset 0 0 24px rgba(224, 17, 31, 0.14);
      text-align: center;
    }
    .tag {
      font-size: 11px;
      letter-spacing: 0.28em;
      text-transform: uppercase;
      color: #ff4455;
      margin-bottom: 12px;
    }
    h1 {
      font-size: 28px;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      text-shadow: 0 0 18px rgba(255, 31, 45, 0.7);
      margin-bottom: 10px;
    }
    p {
      color: #b4b7c2;
      font-size: 14px;
      line-height: 1.6;
      margin-bottom: 24px;
    }
    button {
      padding: 12px 28px;
      background: #09090c;
      color: #ffffff;
      border: 1px solid #ffffff;
      font-weight: 700;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      cursor: pointer;
      transition: all 0.2s ease;
    }
    button:hover {
      background: #e0111f;
      border-color: #ff3040;
      box-shadow: 0 0 26px rgba(255, 31, 45, 0.75);
      transform: translateY(-1px);
    }
    #counter {
      margin-top: 18px;
      font-family: monospace;
      font-size: 13px;
      color: #4dffb8;
      text-shadow: 0 0 10px rgba(77, 255, 184, 0.6);
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="tag">Neon Web Studio</div>
    <h1>Coder Gaurav Goswami</h1>
    <p>Edit this HTML, CSS, or JavaScript and hit Run to preview glowing effects instantly.</p>
    <button id="pulseBtn">Trigger Neon Surge</button>
    <div id="counter">Surges triggered: 0</div>
  </div>
  <script>
    let count = 0;
    const btn = document.getElementById('pulseBtn');
    const out = document.getElementById('counter');
    const colors = ['#ff1f2d', '#00f0ff', '#4dffb8', '#ffd84d', '#c77dff'];
    btn.addEventListener('click', () => {
      count++;
      const c = colors[count % colors.length];
      document.querySelector('.card').style.borderColor = c;
      document.querySelector('.card').style.boxShadow = '0 0 42px ' + c + '66';
      out.style.color = c;
      out.textContent = 'Surges triggered: ' + count;
      console.log('Neon surge #' + count + ' -> ' + c);
    });
  </script>
</body>
</html>`,
  },
  {
    id: 'css',
    name: 'CSS Neon Lab',
    shortLabel: 'CSS',
    extension: 'css',
    runtime: 'preview',
    runtimeLabel: 'Live Preview',
    neonColor: '#00f0ff',
    tagline: 'Pure CSS animations, glows & shaders',
    starterCode: `/* Coder Gaurav Goswami - CSS Neon Energy Ring */
body {
  margin: 0;
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 28px;
  background: #060608;
  font-family: system-ui, sans-serif;
  color: #f5f5f7;
}

.reactor {
  width: 150px;
  height: 150px;
  border-radius: 50%;
  border: 3px solid transparent;
  border-top-color: #ff1f2d;
  border-right-color: #00f0ff;
  box-shadow: 0 0 36px rgba(255, 31, 45, 0.55), inset 0 0 30px rgba(0, 240, 255, 0.35);
  animation: spin 1.6s linear infinite;
  display: grid;
  place-items: center;
}

.core {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: radial-gradient(circle, #ff3040, #7a0710);
  box-shadow: 0 0 30px #ff1f2d, 0 0 60px rgba(255, 31, 45, 0.5);
  animation: pulse 1.2s ease-in-out infinite alternate;
}

.headline {
  font-size: 20px;
  font-weight: 800;
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: #ffffff;
  text-shadow: 0 0 14px #ff1f2d, 0 0 32px rgba(255, 31, 45, 0.65);
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

@keyframes pulse {
  from { transform: scale(0.86); filter: brightness(0.95); }
  to { transform: scale(1.12); filter: brightness(1.3); }
}`,
  },
  {
    id: 'javascript',
    name: 'JavaScript',
    shortLabel: 'JS',
    extension: 'js',
    runtime: 'sandbox',
    runtimeLabel: 'Browser Sandbox',
    neonColor: '#ffd84d',
    tagline: 'ES2024 algorithms, async & live console',
    starterCode: `// Coder Gaurav Goswami - Neon Matrix & Fibonacci Runner
const owner = "Coder Gaurav Goswami";

function fibonacci(n) {
  const seq = [0, 1];
  for (let i = 2; i < n; i++) {
    seq.push(seq[i - 1] + seq[i - 2]);
  }
  return seq.slice(0, n);
}

function buildWave(rows = 5) {
  const glyphs = ["=", "#", "*", "+", "-"];
  return Array.from({ length: rows }, (_, i) => {
    const pad = " ".repeat(rows - i - 1);
    const bar = glyphs[i % glyphs.length].repeat(i * 2 + 1);
    return pad + bar;
  }).join("\\n");
}

console.log("=== " + owner.toUpperCase() + " ===");
console.log("Fibonacci (10):", fibonacci(10).join(" -> "));
console.log("\\nNeon Signal Pyramid:\\n" + buildWave(5));

const themes = ["Crimson Katana", "Neon Tokyo", "Synthwave 84", "Matrix Code"];
console.table(themes.map((name, idx) => ({ id: idx + 1, name, style: "Neon" })));`,
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    shortLabel: 'TS',
    extension: 'ts',
    runtime: 'sandbox',
    runtimeLabel: 'Browser Sandbox',
    neonColor: '#4cc9f0',
    tagline: 'Typed logic transpiled & run in browser',
    starterCode: `// Coder Gaurav Goswami - Typed Code Analyzer
interface CodeProject {
  name: string;
  language: string;
  neonScore: number;
}

const projects: CodeProject[] = [
  { name: "Crimson Compiler", language: "TypeScript", neonScore: 98 },
  { name: "Katana Shaders", language: "CSS", neonScore: 95 },
  { name: "Neural Runner", language: "Python", neonScore: 99 },
];

function summarize(items: CodeProject[]): string {
  const total = items.reduce((acc, item) => acc + item.neonScore, 0);
  const avg = (total / items.length).toFixed(1);
  return \`Analyzed \${items.length} projects | Avg rating: \${avg}\`;
}

for (const project of projects) {
  console.log(\`[\${project.language}] \${project.name} -> \${project.neonScore}\`);
}
console.log(summarize(projects));`,
  },
  {
    id: 'python',
    name: 'Python 3',
    shortLabel: 'PY',
    extension: 'py',
    runtime: 'ai',
    runtimeLabel: 'AI Runtime',
    neonColor: '#4dffb8',
    tagline: 'Scripts, DSA, patterns & data processing',
    starterCode: `# Coder Gaurav Goswami - Python Neon Spiral & Prime Finder
owner = "Coder Gaurav Goswami"

def find_primes(limit):
    primes = []
    for num in range(2, limit + 1):
        if all(num % p != 0 for p in primes if p * p <= num):
            primes.append(num)
    return primes

def print_diamond(height=4):
    print(f"=== {owner.upper()} :: PYTHON 3 ===")
    for i in range(1, height + 1):
        print(" " * (height - i) + "◆ " * i)
    for i in range(height - 1, 0, -1):
        print(" " * (height - i) + "◆ " * i)

print_diamond(4)
primes = find_primes(50)
print(f"\\nFound {len(primes)} prime numbers up to 50:")
print(" -> ".join(map(str, primes)))`,
  },
  {
    id: 'java',
    name: 'Java',
    shortLabel: 'JAVA',
    extension: 'java',
    runtime: 'ai',
    runtimeLabel: 'AI Runtime',
    neonColor: '#ff8a3d',
    tagline: 'OOP, collections & competitive Java',
    starterCode: `// Coder Gaurav Goswami - Java Neon Pattern & Sorting
import java.util.*;

public class Main {
    public static void main(String[] args) {
        String owner = "Coder Gaurav Goswami";
        System.out.println("========================================");
        System.out.println("  STUDIO: " + owner.toUpperCase());
        System.out.println("========================================");

        int[] scores = { 42, 99, 17, 88, 64, 100 };
        Arrays.sort(scores);
        System.out.println("Sorted scores: " + Arrays.toString(scores));

        int n = 5;
        System.out.println("\\nCrimson Triangle Pattern:");
        for (int i = 1; i <= n; i++) {
            System.out.println("  " + "* ".repeat(i));
        }

        System.out.println("\\nWelcome to Java Neon Compiler!");
    }
}`,
  },
  {
    id: 'cpp',
    name: 'C++',
    shortLabel: 'C++',
    extension: 'cpp',
    runtime: 'ai',
    runtimeLabel: 'AI Runtime',
    neonColor: '#5ea0ff',
    tagline: 'Fast STL algorithms & competitive coding',
    starterCode: `// Coder Gaurav Goswami - C++ STL Quick Demo
#include <iostream>
#include <vector>
#include <algorithm>
#include <string>

int main() {
    std::string owner = "Coder Gaurav Goswami";
    std::vector<int> data = {12, 5, 29, 8, 44, 19};

    std::sort(data.begin(), data.end(), std::greater<int>());

    std::cout << "=== " << owner << " (C++20) ===" << std::endl;
    std::cout << "Descending vector: ";
    for (int x : data) {
        std::cout << "[" << x << "] ";
    }
    std::cout << "\\nSum of top 3: " << (data[0] + data[1] + data[2]) << std::endl;
    return 0;
}`,
  },
  {
    id: 'c',
    name: 'C',
    shortLabel: 'C',
    extension: 'c',
    runtime: 'ai',
    runtimeLabel: 'AI Runtime',
    neonColor: '#c084fc',
    tagline: 'Pointers, structs & classic C programs',
    starterCode: `/* Coder Gaurav Goswami - C Factorial & Table */
#include <stdio.h>

long factorial(int n) {
    return (n <= 1) ? 1 : n * factorial(n - 1);
}

int main(void) {
    printf("=== CODER GAURAV GOSWAMI :: C COMPILER ===\\n");
    for (int i = 1; i <= 7; i++) {
        printf("  %d! = %ld\\n", i, factorial(i));
    }
    return 0;
}`,
  },
  {
    id: 'go',
    name: 'Go',
    shortLabel: 'GO',
    extension: 'go',
    runtime: 'ai',
    runtimeLabel: 'AI Runtime',
    neonColor: '#00e5ff',
    tagline: 'Concurrent Go services & clean syntax',
    starterCode: `// Coder Gaurav Goswami - Go Slice & Struct Demo
package main

import "fmt"

type Theme struct {
    Name  string
    Style string
}

func main() {
    themes := []Theme{
        {"Crimson Katana", "Dark Red"},
        {"Neon Tokyo", "Cyber Cyan"},
        {"Matrix Code", "Terminal Green"},
    }
    fmt.Println("=== CODER GAURAV GOSWAMI :: GO ===")
    for i, t := range themes {
        fmt.Printf("%d. %s [%s]\\n", i+1, t.Name, t.Style)
    }
}`,
  },
  {
    id: 'rust',
    name: 'Rust',
    shortLabel: 'RS',
    extension: 'rs',
    runtime: 'ai',
    runtimeLabel: 'AI Runtime',
    neonColor: '#ff6e40',
    tagline: 'Safe systems code & pattern matching',
    starterCode: `// Coder Gaurav Goswami - Rust Pattern Match
fn main() {
    let owner = "Coder Gaurav Goswami";
    let nums = vec![3, 6, 9, 12, 15];
    let squares: Vec<i32> = nums.iter().map(|n| n * n).collect();

    println!("=== {} :: RUST ===", owner);
    println!("Input:   {:?}", nums);
    println!("Squares: {:?}", squares);
    println!("Total:   {}", squares.iter().sum::<i32>());
}`,
  },
  {
    id: 'php',
    name: 'PHP',
    shortLabel: 'PHP',
    extension: 'php',
    runtime: 'ai',
    runtimeLabel: 'AI Runtime',
    neonColor: '#a78bfa',
    tagline: 'Server scripts, arrays & string utilities',
    starterCode: `<?php
// Coder Gaurav Goswami - PHP Array Formatter
$owner = "Coder Gaurav Goswami";
$stack = ["HTML", "CSS", "JavaScript", "Python", "Java", "C++"];

echo "=== $owner :: PHP 8 ===\\n";
foreach ($stack as $i => $lang) {
    $num = $i + 1;
    echo "  [$num] $lang Ready\\n";
}
echo "Total languages highlighted: " . count($stack) . "\\n";
?>`,
  },
  {
    id: 'ruby',
    name: 'Ruby',
    shortLabel: 'RB',
    extension: 'rb',
    runtime: 'ai',
    runtimeLabel: 'AI Runtime',
    neonColor: '#ff477e',
    tagline: 'Expressive scripting & enumerables',
    starterCode: `# Coder Gaurav Goswami - Ruby Enumerable Showcase
owner = "Coder Gaurav Goswami"
languages = %w[Ruby Python Java Rust Go CSS]

puts "=== #{owner.upcase} :: RUBY ==="
languages.each_with_index do |lang, idx|
  puts "  #{idx + 1}. #{lang.ljust(8)} => Neon Ready"
end`,
  },
  {
    id: 'sql',
    name: 'SQL',
    shortLabel: 'SQL',
    extension: 'sql',
    runtime: 'ai',
    runtimeLabel: 'AI Runtime',
    neonColor: '#facc15',
    tagline: 'Queries, joins & relational schemas',
    starterCode: `-- Coder Gaurav Goswami - SQL Themes Query
CREATE TABLE compiler_themes (
  id INT PRIMARY KEY,
  name VARCHAR(60),
  category VARCHAR(40),
  accent_hex VARCHAR(10)
);

INSERT INTO compiler_themes VALUES
  (1, 'Crimson Katana', 'Crimson', '#ff1f2d'),
  (2, 'Neon Tokyo', 'Cyber', '#00f0ff'),
  (3, 'Matrix Code', 'Terminal', '#00ff41'),
  (4, 'Synthwave 84', 'Retro', '#ff7edb');

SELECT name, category, accent_hex
FROM compiler_themes
ORDER BY name ASC;`,
  },
  {
    id: 'bash',
    name: 'Bash',
    shortLabel: 'SH',
    extension: 'sh',
    runtime: 'ai',
    runtimeLabel: 'AI Runtime',
    neonColor: '#00ff41',
    tagline: 'Shell automation & terminal scripts',
    starterCode: `#!/usr/bin/env bash
# Coder Gaurav Goswami - Bash Greeting Script
OWNER="Coder Gaurav Goswami"
echo "=================================="
echo "  $OWNER"
echo "  Neon Compiler Terminal"
echo "=================================="

for lang in Java Python CSS HTML C++ Rust; do
  echo "  -> Checking $lang profile... OK"
done`,
  },
];

export const getLanguageConfig = (id: LanguageId): LanguageConfig => {
  return LANGUAGES.find((l) => l.id === id) ?? LANGUAGES[0];
};
