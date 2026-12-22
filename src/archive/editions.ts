import * as Convex from "@alchemy.run/convex";
import { Edition } from "../edition.ts";

export const Editions = Convex.Table("editions", Edition);
