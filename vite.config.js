export default {
  server: {
    proxy: {
      "^/(login|logout|register|readings|reports)(/|$|[?])":
        "http://localhost:3000",
    },
  },
};
