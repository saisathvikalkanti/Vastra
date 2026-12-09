// String & slug helpers

export const escapeRegex = (str) => {
  if (!str) return "";
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

export const generateSlug = (text) => {
  if (!text) return "";
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
};

// Pagination helpers

export const getPaginationParams = ({
  page = 1,
  limit = 10,
  order = "desc",
} = {}) => {
  const pageNumber = Number(page) || 1;
  const limitNumber = Number(limit) || 10;
  const skip = (pageNumber - 1) * limitNumber;
  const sortOrder = order === "asc" ? 1 : -1;

  return {
    pageNumber,
    limitNumber,
    skip,
    sortOrder,
  };
};

export const buildPagination = ({
  totalItems,
  pageNumber,
  limitNumber,
  totalKey = "totalItems",
}) => {
  const totalPages = Math.ceil(totalItems / limitNumber);

  return {
    [totalKey]: totalItems,
    totalPages,
    currentPage: pageNumber,
    limit: limitNumber,
    hasNextPage: pageNumber < totalPages,
    hasPrevPage: pageNumber > 1,
  };
};

// Date helpers

export const getStartOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};
