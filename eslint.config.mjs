import coreWebVitals from "eslint-config-next/core-web-vitals";

const eslintConfig = [
  ...coreWebVitals,
  {
    ignores: [".next/**", ".next-dev/**", "out/**", "build/**", "node_modules/**", "src/ai/**"],
  },
  {
    // Next 14 uses React 18 without React Compiler; disable React Compiler-only hook lint rules
    // bundled in eslint-config-next v16 while keeping standard React/Next/Hooks rules active.
    rules: {
      "react-hooks/set-state-in-effect": "off",
      "react-hooks/purity": "off",
      "react-hooks/use-memo": "off",
      "react-hooks/immutability": "off",
    },
  },
];

export default eslintConfig;
