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
