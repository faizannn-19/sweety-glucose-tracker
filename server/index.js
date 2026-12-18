import { setup } from "./db.js";
import { app } from "./app.js";
await setup();
const port = Number(process.env.PORT || 3000);
app.listen(port, () =>
  console.log("Sweety running at http://localhost:" + port),
);
