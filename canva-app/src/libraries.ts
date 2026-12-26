import libraryCatalog from "../../data/all-libraries.json";
import type { LibraryOption } from "./types";

const libraryMap = new Map<string, LibraryOption>();
libraryCatalog.forEach(({ id, name }) => {
  const normId = id === "iconify-akar-icons" || id === "akar" ? "akar-icons" : id;
  const normName = id === "iconify-akar-icons" || id === "akar" ? "Akar Icons" : name;
  if (!libraryMap.has(normId)) {
    libraryMap.set(normId, { id: normId, name: normName });
  }
});

export const FALLBACK_LIBRARY_OPTIONS: LibraryOption[] = [...libraryMap.values()]
  .sort((left, right) => left.name.localeCompare(right.name));

