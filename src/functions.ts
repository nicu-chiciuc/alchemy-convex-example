import { printEdition } from "./print.node.ts";
import { publish } from "./publish.ts";
import { read } from "./read.ts";
import { submit } from "./submit.ts";

export const functions = [submit, read, publish, printEdition] as const;
