export const getApprovedBooks = response => {
  const books = Array.isArray(response)
    ? response
    : Array.isArray(response?.data)
      ? response.data
      : Array.isArray(response?.data?.books)
        ? response.data.books
        : [];

  return books.filter(book => book?.approved === true);
};
