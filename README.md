# AlgoVerse

**Explore Data Structures. Visualize Algorithms. Understand Every Step.**

AlgoVerse is an interactive web platform for learning Data Structures and Algorithms (DSA) and the Design and Analysis of Algorithms (DAA). You enter your own data, run an operation, and follow it one step at a time.

![Dijkstra's algorithm running in AlgoVerse](front%20end/dashboard/algorithms/Phase%201/screenshots/03-dijkstra.png)

## Contents

- [Overview](#overview)
- [Core features](#core-features)
- [Modules and topics](#modules-and-topics)
- [Screenshots](#screenshots)
- [Technology stack](#technology-stack)
- [Architecture](#architecture)
- [Getting started](#getting-started)
- [Production build](#production-build)
- [Project structure](#project-structure)
- [Testing and quality assurance](#testing-and-quality-assurance)
- [Status and roadmap](#status-and-roadmap)
- [Contributing](#contributing)
- [License](#license)
- [Author](#author)

## Overview

Data structures and algorithms are usually taught with finished code and static pictures. What is hard to see is what happens in between: which pointer moves, which values are compared, and why the next step follows.

AlgoVerse shows these steps. Every operation is recorded as a sequence of states. Each state is drawn as a diagram and explained in plain language, and in the data structure modules it is also linked to the matching line of code. Students can pause, go back, change the input and compare best, average and worst cases.

## Core features

- **Interactive visualizations** of arrays, linked lists, stacks, queues, hash tables, trees and graphs, using your own input or ready-made examples.
- **Step-by-step execution** with an explanation for every step.
- **Playback controls:** play, pause, previous, next, reset, a timeline slider, a clickable step list, and speeds of 1x, 1.5x and 2x.
- **C++ and Python code** for the data structure modules, with the current line highlighted. The Graph and Algorithms modules explain concepts and steps without code panels.
- **Complexity information** for operations and algorithms.
- **Graph editor:** directed or undirected, weighted or unweighted, with movable vertices and three synchronized views (drawing, adjacency list, adjacency matrix).
- **17 graph algorithms** that run on the graph you built, showing their queues, distance tables, sets or stacks.
- **Input validation** that explains what is wrong and how to fix it.
- **Dark and Light themes**, remembered in the browser.
- **Responsive layout** for desktop and mobile.

## Modules and topics

| Module | Types | Topics |
| --- | --- | --- |
| **Arrays** | – | Traversal, searching (linear, binary), sorting (bubble, selection, insertion, merge, quick, heap), insertion, deletion |
| **Linked Lists** | Singly, Doubly, Circular Singly, Circular Doubly | Traversal, searching, sorting, insertion, deletion |
| **Stacks** | Array-based, linked-list-based | Traversal, searching, sorting, push, pop |
| **Queues** | Linear, Circular, Priority, Deque, Circular Deque | Traversal, searching, sorting, insertion, deletion |
| **Hash Tables** | Separate Chaining, Linear Probing, Quadratic Probing | Traversal, searching, sorting a copy of the entries, insertion, deletion |
| **Trees** | Binary Search Tree, AVL Tree, Heap Tree (max and min) | Traversal, searching, sorting, insertion, deletion; rotations in AVL trees, heapify and build heap in heaps |
| **Graph** | Directed or undirected, weighted or unweighted | Building and editing graphs, three representations, explanations of BFS, DFS, iterative DFS and recursive DFS |
| **Algorithms** | 17 graph algorithms | See below |

In the Graph module, the traversal techniques are explained but not executed.

### Algorithms

| Category | Algorithms |
| --- | --- |
| **Shortest Path** | Dijkstra's Algorithm, Bellman-Ford Algorithm, Floyd-Warshall Algorithm, A* Search Algorithm, Bidirectional BFS |
| **Minimum Spanning Tree** | Prim's Algorithm, Kruskal's Algorithm, Borůvka's Algorithm |
| **Graph Analysis** | Cycle Detection using DFS, Cycle Detection using BFS, Cycle Detection using Union-Find, Topological Sorting using DFS, Kahn's Algorithm |
| **Connectivity** | Connected Components, Strongly Connected Components (Kosaraju), Strongly Connected Components (Tarjan) |
| **Graph Structure** | Bridges and Articulation Points |

## Screenshots

| Array sorting with code | Graph editor, light theme |
| --- | --- |
| ![Array sorting with synchronized code](front%20end/Theme/screenshots/06-array-sorting-code-dark.png) | ![Graph editor in the light theme](front%20end/dashboard/graph/screenshots/06-light-graphical.png) |

| Hash table with chaining | Bridges and articulation points |
| --- | --- |
| ![Insertion into a hash table with chaining](front%20end/dashboard/hashtable/screenshots/02-chaining-insertion.png) | ![Bridges and articulation points in the light theme](front%20end/dashboard/algorithms/Phase%202/screenshots/15-bridges-result-light.png) |

More screenshots are in the `screenshots` folder of each module.

## Technology stack

| Area | Technology |
| --- | --- |
| Language | JavaScript (ES modules, JSX) |
| User interface | React 19 |
| Routing | React Router 7 |
| Build tool | Vite 8 |
| Animation | Framer Motion |
| Visualizations | Own SVG and HTML components, no chart or graph library |
| Styling | Plain CSS with custom properties for the themes |
| Icons and font | Lucide React, Poppins (Fontsource) |

AlgoVerse runs entirely in the browser. It has no backend and no database.

## Architecture

- **Homepage** (`front end/homepage`): the landing page, the routes, and the only `package.json` with dependencies. The learning workspace loads when `/app` is opened.
- **Dashboard** (`front end/dashboard`): one shared shell with navigation bar, operation sidebar, workspace and Learning Panel. Most modules load only when they are first opened.
- **Execution separate from display:** the logic of an operation runs first and produces a list of states. The components only draw the current state, so diagram, explanation and code always show the same step.
- **Shared playback:** all modules use the same playback logic for timing, slider, speed and step navigation.
- **Learning Panel:** shows the execution steps, and the C++ and Python code or an "About" page, depending on the module.
- **Shared graph:** the Graph module holds the only copy of the graph. The Algorithms module works on that same graph and never changes it while an algorithm runs.
- **Themes** (`front end/Theme`): colours are defined once as CSS custom properties and used by all modules.

`index.html` is at the repository root, next to `front end`. `front end/homepage/vite.config.js` sets this up.

## Getting started

**Requirements:** Git, and Node.js 20.19 or later (for Node.js 22: 22.12 or later).

The commands work in PowerShell, Command Prompt and Git Bash. The app has to be started from `front end/homepage`, not from the repository root:

```bash
git clone https://github.com/MuhammadAbdullahKhan11may/Algoverse-Project-.git
cd Algoverse-Project-
cd "front end/homepage"
npm install
npm run dev
```

Then open <http://localhost:5173>. If the port is in use, Vite prints another address. The workspace is at `/app`.

## Production build

In `front end/homepage`:

```bash
npm run build
npm run preview
```

The build is written to `front end/homepage/dist`. `npm run preview` serves it locally. The app uses client-side routing, so a web server must answer unknown paths with `index.html`.

## Project structure

```text
.
├── index.html                  Entry page
├── README.md
└── front end/
    ├── homepage/               Landing page, routes, package.json, Vite configuration
    │   ├── assets/
    │   └── src/
    ├── dashboard/              Learning workspace
    │   ├── arrays/             Arrays, and the shared dashboard shell and playback
    │   ├── linklist/           Four linked list types
    │   ├── stacks/             Array-based and linked-list-based stacks
    │   ├── queues/             Five queue types, and the project backlog
    │   ├── hashtable/          Three collision techniques
    │   ├── trees/              BST, AVL and Heap Tree
    │   ├── graph/              Graph model, editor and representations
    │   └── algorithms/         Graph algorithms, Phase 1 and Phase 2
    └── Theme/                  Dark and Light themes
```

Most modules have their own README with design decisions, complexity and limitations.

## Testing and quality assurance

The repository contains 14 logic test scripts and 11 program test scripts for stacks, queues, hash tables, trees, graph and algorithms.

- **Logic tests** (`logic.test.mjs`) check the recorded states, for example against separately written reference models.
- **Program tests** (`programs.test.mjs`) compile and run the generated C++ and Python programs and compare their output with the app. They need Windows, MSVC and Python.

The logic tests need only Node.js. Example, from the repository root:

```bash
node "front end/dashboard/graph/tests/logic.test.mjs"
node "front end/dashboard/algorithms/Phase 2/tests/logic.test.mjs" 100 42
```

**Results documented during development** (December 2026):

| Module | Documented result |
| --- | --- |
| Hash Tables | 2,996,909 logic checks, 0 failed; 153 of 153 programs match the app |
| Binary Search Tree | 11,153,000 logic checks, 0 failed; 162 of 162 programs match the app |
| AVL Tree | 22,928,604 logic checks, 0 failed; 208 of 208 programs match the app |
| Heap Tree | 5,397,062 logic checks, 0 failed; 298 of 298 programs match the app |
| Algorithms, Phase 1 | 805,313 logic checks, 0 failed |
| Algorithms, Phase 2 | 2,762,895 logic checks, 0 failed |

These figures come from the module READMEs. They are not results of a continuous integration run. Browser checks of playback, layout from 320 to 1440 px and contrast in both themes were done in Chrome with simulated phone sizes. Their scripts are not part of the repository.

## Status and roadmap

All modules listed above are implemented. Known limitations and postponed ideas are recorded in the [project backlog](front%20end/dashboard/queues/shared/BACKLOG.md).

Ideas that are **not implemented yet**:

- Undo and saved graphs
- Comparing two algorithms side by side
- Skipping between the passes of long algorithm runs
- A condensed view of strongly connected components, and a drawing of the Union-Find trees
- Resizing hash tables, and more hash functions

## Contributing

Suggestions and bug reports are welcome as GitHub issues. For a code change:

1. Fork the repository and create a branch.
2. Keep the change focused, and follow the structure of the module.
3. Run the logic tests of the module, if it has any, and `npm run build`.
4. Open a pull request that explains what changed and why.

## License

This project is not yet distributed under an explicit open-source license.

## Author

**Muhammad Abdullah Khan**

GitHub: [MuhammadAbdullahKhan11may](https://github.com/MuhammadAbdullahKhan11may)
