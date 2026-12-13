import { isEmpty, isString } from "remeda";
export const isFilledString = (obj: unknown): obj is string => isString(obj) && !isEmpty(obj);

export const isValidHttpUrl = (obj: unknown): obj is string => {
  try {
    const url = new URL(obj as string);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

export const isHexColor = (obj: unknown): obj is string => isString(obj) && /^#[0-9a-fA-F]{6}$/.test(obj);

// Remove whitespace from the right side of the input string.
export const rtrim = (x: string): string => x.replace(/\s+$/gm, "");
