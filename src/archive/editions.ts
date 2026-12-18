import * as Convex from "@alchemy.run/convex/Server";
import { Edition } from "../edition.ts";

export const Editions = Convex.Table("editions", Edition);
