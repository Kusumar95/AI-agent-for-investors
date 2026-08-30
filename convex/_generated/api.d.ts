/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx concave codegen`.
 * @module
 */

import type * as criteria from "../criteria.js";
import type * as crons from "../crons.js";
import type * as ingest from "../ingest.js";
import type * as lib_extraction from "../lib/extraction.js";
import type * as lib_identity from "../lib/identity.js";
import type * as lib_matching from "../lib/matching.js";
import type * as listings from "../listings.js";
import type * as matches from "../matches.js";
import type * as sources from "../sources.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  "criteria": typeof criteria;
  "crons": typeof crons;
  "ingest": typeof ingest;
  "lib/extraction": typeof lib_extraction;
  "lib/identity": typeof lib_identity;
  "lib/matching": typeof lib_matching;
  "listings": typeof listings;
  "matches": typeof matches;
  "sources": typeof sources;
}>;

export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
