export interface QuizQuestion {
  question: string;
  options: string[];
  answerIndex: number;
  explanation: string;
}

export interface StudyNote {
  id: string;
  title: string;
  subject: string;
  summary: string;
  formulas: string[];
  content: string;
  codeExample?: string;
  codeLanguage?: 'html' | 'css' | 'javascript' | 'python' | 'java';
  quiz?: QuizQuestion[];
  createdAt: string;
  isCustom?: boolean;
}

export const DEFAULT_SUBJECTS = [
  'Python',
  'Java',
  'HTML',
  'CSS',
  'Class 11 Physics',
  'Class 11 Chemistry',
];

export const INITIAL_NOTES: StudyNote[] = [
  {
    id: 'py-fundamentals',
    title: 'Variables, Loops & Comprehensions',
    subject: 'Python',
    summary: 'Core Python data structures, iteration patterns, and compact list comprehensions.',
    formulas: [
      '[expr for item in iterable if condition]',
      'def func_name(param=default): return value',
      'dict.get(key, fallback)',
      'range(start, stop, step)',
    ],
    content:
      'Python uses dynamic typing and indentation blocks instead of braces. Prefer list comprehensions for clean transformations, enumerate() when you need both index and value, and f-strings for readable formatting.',
    codeLanguage: 'python',
    codeExample: `# Python List Comprehension & Enumerate
nums = [1, 2, 3, 4, 5, 6]
squares = [n * n for n in nums if n % 2 == 0]
print("Even squares:", squares)

for idx, val in enumerate(squares, start=1):
    print(f"{idx}. value = {val}")`,
    createdAt: '2026-12-27',
  },
  {
    id: 'py-oop',
    title: 'Functions, Classes & OOP Basics',
    subject: 'Python',
    summary: 'Build reusable classes with __init__, instance methods, and inheritance.',
    formulas: [
      'class Child(Parent):',
      'def __init__(self, args):',
      'super().__init__(args)',
    ],
    content:
      'Every Python class method receives self as its first argument pointing to the current object instance. Use __init__ to set initial attributes and __str__ to define clean printed representations.',
    codeLanguage: 'python',
    codeExample: `class Student:
    def __init__(self, name, track):
        self.name = name
        self.track = track

    def greet(self):
        return f"Hello! I am {self.name} studying {self.track}."

coder = Student("Gaurav Goswami", "AI & Web")
print(coder.greet())`,
    createdAt: '2026-12-27',
  },
  {
    id: 'java-oop',
    title: 'OOP Pillars & Class Syntax',
    subject: 'Java',
    summary: 'Encapsulation, inheritance, polymorphism, and abstraction in Java.',
    formulas: [
      'public class Name { public static void main(String[] args) {} }',
      'class SubClass extends SuperClass',
      'ArrayList<String> list = new ArrayList<>();',
    ],
    content:
      'Java is strongly typed and compiles to bytecode running on the JVM. Encapsulate fields using private modifiers and expose public getters/setters. Use interfaces for multiple inheritance of behavior.',
    codeLanguage: 'java',
    codeExample: `public class Main {
    static class Hero {
        private final String name;
        Hero(String name) { this.name = name; }
        void introduce() {
            System.out.println("Builder: " + name);
        }
    }

    public static void main(String[] args) {
        Hero h = new Hero("Coder Gaurav Goswami");
        h.introduce();
    }
}`,
    createdAt: '2026-12-27',
  },
  {
    id: 'java-arrays',
    title: 'Arrays, Loops & Exception Handling',
    subject: 'Java',
    summary: 'Working with fixed arrays, enhanced for-loops, and try-catch blocks.',
    formulas: [
      'int[] arr = new int[n];',
      'Arrays.sort(arr);',
      'try { ... } catch (Exception e) { ... } finally { ... }',
    ],
    content:
      'Arrays in Java have a fixed length accessed via arr.length. Wrap risky parsing, division, or file operations inside try-catch blocks so runtime errors are handled gracefully.',
    codeLanguage: 'java',
    codeExample: `import java.util.Arrays;

public class Main {
    public static void main(String[] args) {
        int[] marks = {88, 94, 79, 97, 85};
        Arrays.sort(marks);
        System.out.println("Sorted: " + Arrays.toString(marks));
        System.out.println("Top Score: " + marks[marks.length - 1]);
    }
}`,
    createdAt: '2026-12-27',
  },
  {
    id: 'html-semantic',
    title: 'Semantic HTML5 & Forms',
    subject: 'HTML',
    summary: 'Accessible page landmarks, heading hierarchy, and modern form inputs.',
    formulas: [
      '<header>, <nav>, <main>, <section>, <article>, <footer>',
      '<label for="id"> + <input id="id" type="email" required />',
      '<img src="..." alt="clear description" />',
    ],
    content:
      'Semantic HTML gives screen readers, search engines, and stylesheets clear meaning. Keep one <h1> per page, pair every form input with a <label>, and prefer <button> for actions over clickable <div> elements.',
    codeLanguage: 'html',
    codeExample: `<section style="padding:24px;background:#08080b;color:#fff;font-family:sans-serif;border:1px solid #ff1f2d">
  <h2 style="margin:0 0 8px">Quick Contact Form</h2>
  <form onsubmit="event.preventDefault();alert('Submitted!')">
    <label for="email" style="display:block;font-size:12px;margin-bottom:4px">Email</label>
    <input id="email" type="email" required placeholder="you@example.com" style="padding:8px;width:100%;max-width:260px;background:#111;color:#fff;border:1px solid #555" />
    <button type="submit" style="margin-left:8px;padding:8px 16px;background:#e0111f;color:#fff;border:0;cursor:pointer">Send</button>
  </form>
</section>`,
    createdAt: '2026-12-27',
  },
  {
    id: 'css-grid-neon',
    title: 'Flexbox, Grid & Neon Glow Effects',
    subject: 'CSS',
    summary: 'Responsive layout primitives paired with layered text-shadow and box-shadow glow.',
    formulas: [
      'display: flex; align-items: center; justify-content: space-between;',
      'display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));',
      'box-shadow: 0 0 24px rgba(255, 31, 45, 0.5);',
    ],
    content:
      'Use Flexbox for 1D alignment (navbars, button rows) and CSS Grid for 2D card layouts. Combine dark obsidian surfaces with crisp high-contrast neon borders and layered soft shadows for glowing cyber aesthetics.',
    codeLanguage: 'css',
    codeExample: `body {
  margin: 0;
  min-height: 100vh;
  display: grid;
  place-items: center;
  background: #060608;
  color: #fff;
  font-family: system-ui, sans-serif;
}
.headline {
  padding: 18px 28px;
  border: 1px solid #ff1f2d;
  text-transform: uppercase;
  letter-spacing: 0.14em;
  box-shadow: 0 0 28px rgba(255, 31, 45, 0.55);
  text-shadow: 0 0 12px rgba(255, 31, 45, 0.85);
}`,
    createdAt: '2026-12-27',
  },
  {
    id: 'phy-kinematics',
    title: 'Kinematics & Equations of Motion',
    subject: 'Class 11 Physics',
    summary: 'Uniformly accelerated straight-line motion, projectile range, and velocity-time relations.',
    formulas: [
      'v = u + at',
      's = ut + ½at²',
      'v² = u² + 2as',
      'Projectile Range: R = (u² sin 2θ) / g',
      'Max Height: H = (u² sin²θ) / (2g)',
    ],
    content:
      'Kinematics describes motion without analyzing its causes. Always define a positive axis before assigning signs to displacement (s), velocity (u, v), and acceleration (a). For free fall under gravity near Earth, take g ≈ 9.8 m/s² downward.',
    createdAt: '2026-12-27',
  },
  {
    id: 'phy-laws-energy',
    title: "Newton's Laws, Work & Energy",
    subject: 'Class 11 Physics',
    summary: 'Force dynamics, momentum conservation, kinetic/potential energy, and work-energy theorem.',
    formulas: [
      'F = ma (dp/dt)',
      'Momentum: p = mv',
      'Work: W = F · s · cos θ',
      'Kinetic Energy: K = ½mv²',
      'Gravitational PE: U = mgh',
      'Power: P = W / t = F · v',
    ],
    content:
      "Newton's 1st law defines inertia, the 2nd law quantifies force as the rate of change of momentum, and the 3rd law pairs equal and opposite action-reaction forces on different bodies. The work-energy theorem states net work equals the change in kinetic energy.",
    createdAt: '2026-12-27',
  },
  {
    id: 'phy-gravitation',
    title: 'Gravitation & Orbital Velocity',
    subject: 'Class 11 Physics',
    summary: 'Universal law of gravitation, acceleration due to gravity, and escape velocity.',
    formulas: [
      'F = G (m₁ m₂) / r²   (G = 6.67 × 10⁻¹¹ N·m²/kg²)',
      'g = GM / R²',
      'Orbital Velocity: vₒ = √(GM / r)',
      'Escape Velocity: vₑ = √(2GM / R) = √2 · vₒ',
    ],
    content:
      'Gravity is always attractive and follows an inverse-square law. Escape velocity from Earth surface is about 11.2 km/s and is independent of the mass of the projected object.',
    createdAt: '2026-12-27',
  },
  {
    id: 'chem-mole',
    title: 'Mole Concept & Stoichiometry',
    subject: 'Class 11 Chemistry',
    summary: 'Molar mass, Avogadro number, limiting reagent, and empirical formulas.',
    formulas: [
      'n = Given Mass / Molar Mass',
      'N = n × Nₐ   (Nₐ = 6.022 × 10²³ mol⁻¹)',
      'Molarity (M) = moles of solute / Volume of solution (L)',
      'PV = nRT   (Ideal Gas Equation)',
    ],
    content:
      'One mole of any substance contains exactly 6.022 × 10²³ particles. For chemical reactions, always balance the equation first, convert reactants to moles, and identify the limiting reagent (the reactant that runs out first).',
    createdAt: '2026-12-27',
  },
  {
    id: 'chem-atomic',
    title: 'Atomic Structure & Quantum Numbers',
    subject: 'Class 11 Chemistry',
    summary: 'Bohr energy levels, de Broglie wavelength, and the four quantum numbers.',
    formulas: [
      'E = hν = hc / λ',
      'de Broglie Wavelength: λ = h / (mv)',
      'Heisenberg Uncertainty: Δx · Δp ≥ h / (4π)',
      'Bohr Energy: Eₙ = -13.6 (Z² / n²) eV',
    ],
    content:
      'The four quantum numbers describe an electron completely: principal (n) for shell/energy, azimuthal (l = 0 to n-1) for subshell shape, magnetic (mₗ = -l to +l) for orientation, and spin (mₛ = ±½). Fill orbitals following Aufbau, Pauli Exclusion, and Hund’s rules.',
    createdAt: '2026-12-27',
  },
  {
    id: 'chem-bonding',
    title: 'Chemical Bonding & Periodic Trends',
    subject: 'Class 11 Chemistry',
    summary: 'Ionization enthalpy, electronegativity, VSEPR shapes, and hybridization.',
    formulas: [
      'Bond Order = ½ (N_b - N_a)',
      'Steric Number = σ bonds + lone pairs',
      'SN 2: sp (Linear) · SN 3: sp² (Trigonal planar) · SN 4: sp³ (Tetrahedral)',
    ],
    content:
      'Across a period (left to right), atomic radius generally decreases while ionization enthalpy and electronegativity increase due to higher effective nuclear charge. Down a group, atomic radius increases and ionization energy decreases.',
    createdAt: '2026-12-27',
  },
];

const NOTES_STORAGE_KEY = 'cgg_notes_center_v1';
const SUBJECTS_STORAGE_KEY = 'cgg_subjects_v1';

export function loadNotes(): StudyNote[] {
  try {
    const raw = localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return INITIAL_NOTES;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_NOTES;
  } catch {
    return INITIAL_NOTES;
  }
}

export function saveNotes(notes: StudyNote[]): void {
  try {
    localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // ignore quota issues
  }
}

export function loadSubjects(): string[] {
  try {
    const raw = localStorage.getItem(SUBJECTS_STORAGE_KEY);
    if (!raw) return DEFAULT_SUBJECTS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const merged = Array.from(new Set([...DEFAULT_SUBJECTS, ...parsed.filter((s) => typeof s === 'string')]));
      return merged;
    }
    return DEFAULT_SUBJECTS;
  } catch {
    return DEFAULT_SUBJECTS;
  }
}

export function saveSubjects(subjects: string[]): void {
  try {
    localStorage.setItem(SUBJECTS_STORAGE_KEY, JSON.stringify(subjects));
  } catch {
    // ignore
  }
}
