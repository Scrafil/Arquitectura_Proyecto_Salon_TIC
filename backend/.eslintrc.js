module.exports = {
  parser: require.resolve("@typescript-eslint/parser", {
    paths: [__dirname + "/NestJs-SupaBase"],
  }),
  parserOptions: {
    ecmaVersion: "latest",
    sourceType: "module",
  },
  rules: {
    complexity: ["error", { max: 1 }],
  },
};