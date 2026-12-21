# Daymark — Development & Learning

Daymark is a web application for development and learning. This repository contains the initialised frontend foundation ready for feature development.

## Technology Stack

- **React 19** — UI library (JavaScript / JSX)
- **Vite 8** — Development server and production bundler
- **Tailwind CSS 4** — Utility-first styling via the `@tailwindcss/vite` plugin
- **ESLint 10** — Linting with React Hooks and React Refresh rules
- **npm** — Package management

## Project Structure

```text
Daymark-/
├── public/            # Static assets served directly at the root
├── src/
│   ├── assets/        # Imported media, images, and fonts
│   ├── components/    # Reusable UI components
│   ├── hooks/         # Custom React hooks
│   ├── layouts/       # Shared page layout components
│   ├── lib/           # Utility functions and shared helpers
│   ├── pages/         # Route/screen-level components
│   ├── styles/
│   │   └── index.css  # Global styles and Tailwind CSS entry point
│   ├── App.jsx        # Root application component
│   └── main.jsx       # Application entry point
├── eslint.config.js   # ESLint flat configuration
├── index.html         # HTML entry point
├── package.json       # Project manifest and npm scripts
└── vite.config.js     # Vite and Tailwind plugin configuration
```

Empty directories currently include a `.gitkeep` file so Git tracks the structure.

## Installation

Prerequisites: [Node.js](https://nodejs.org/) (v20.19+ or v22.12+ recommended; initialised on Node v24.17.0) and npm.

```bash
git clone <repository-url>
cd Daymark-
npm install
```

## Development Commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server with Hot Module Replacement (HMR) |
| `npm run build` | Build the application for production into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the project |

## Current Development Status

**Initialised — Foundation Complete**

- React + Vite (JavaScript) application scaffolded at the repository root.
- Tailwind CSS v4 configured using the official `@tailwindcss/vite` plugin.
- ESLint flat config set up with recommended JS, React Hooks, and React Refresh rules.
- Initial scalable folder structure and minimal placeholder screen in place.
- No application features, authentication, database integration, or AI functionality have been implemented yet.
