import { writeFile } from "node:fs/promises";
import { discover } from "./discovery";
const reports = await discover();
await writeFile("directory.local", JSON.stringify(reports));
for (const row of reports)
  console.log(row.name, row.state, row.articles.length);
