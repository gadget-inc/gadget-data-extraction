export default {
  test: {
    environment: "node",
    globals: true,
    setupFiles: ["spec/setup.js"],
    include: ["spec/**/*.test.js"],
  },
};
