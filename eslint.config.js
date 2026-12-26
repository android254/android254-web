import js from "@eslint/js";
import jsxA11y from "eslint-plugin-jsx-a11y";
import reactHooks from "eslint-plugin-react-hooks";
import tseslint from "typescript-eslint";

// Layers only import downwards. See docs/architecture.md.
function layer(name, forbidden) {
  return {
    files: [`app/${name}/**/*.{ts,tsx}`],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: forbidden.flatMap((other) => [`~/${other}/*`, `../${other}/*`]),
              message: `app/${name} can't import from this layer. See docs/architecture.md.`,
            },
          ],
        },
      ],
    },
  };
}

export default tseslint.config(
  { ignores: ["build", ".react-router", ".cloudflare"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  reactHooks.configs.flat.recommended,
  jsxA11y.flatConfigs.recommended,
  layer("core", ["ui", "shell", "features", "routes"]),
  layer("ui", ["core", "shell", "features", "routes"]),
  layer("shell", ["features", "routes"]),
  layer("features", ["shell", "routes"]),
);
