import type { LanguageId } from './languages';

export interface SavedSnippet {
  id: string;
  title: string;
  language: LanguageId;
  code: string;
  updatedAt: string;
}

const STORAGE_KEY = 'cgg_studio_snippets_v1';

export const DEFAULT_SNIPPETS: SavedSnippet[] = [
  {
    id: 'snip-neon-card',
    title: 'Crimson Neon Glow Card',
    language: 'html',
    updatedAt: '2026-12-27',
    code: `<!DOCTYPE html>
<html lang="en">
<head>
  <style>
    body {
      margin: 0; min-height: 100vh; display: grid; place-items: center;
      background: #060608; font-family: system-ui, sans-serif; color: #fff;
    }
    .box {
      padding: 28px 38px; border: 1px solid #ff1f2d;
      background: #0d0d12; box-shadow: 0 0 36px rgba(255,31,45,0.45);
      text-transform: uppercase; letter-spacing: 0.14em;
    }
  </style>
</head>
<body>
  <div class="box">Gaurav Goswami · Neon Ready</div>
</body>
</html>`,
  },
  {
    id: 'snip-java-matrix',
    title: 'Java Array Reverse & Max',
    language: 'java',
    updatedAt: '2026-12-27',
    code: `import java.util.*;

public class Main {
    public static void main(String[] args) {
        int[] arr = {14, 92, 37, 68, 55};
        int max = Arrays.stream(arr).max().getAsInt();
        System.out.println("Coder Gaurav Goswami - Java");
        System.out.println("Array: " + Arrays.toString(arr));
        System.out.println("Max Value: " + max);
    }
}`,
  },
  {
    id: 'snip-py-heart',
    title: 'Python Star Pyramid',
    language: 'python',
    updatedAt: '2026-12-27',
    code: `# Coder Gaurav Goswami - Python Pattern
rows = 6
for i in range(1, rows + 1):
    print(" " * (rows - i) + "★ " * i)
print("Done!")`,
  },
];

export function loadSnippets(): SavedSnippet[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SNIPPETS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : DEFAULT_SNIPPETS;
  } catch {
    return DEFAULT_SNIPPETS;
  }
}

export function saveSnippets(snippets: SavedSnippet[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snippets));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
