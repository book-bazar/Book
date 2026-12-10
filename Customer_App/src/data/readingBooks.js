export const READING_BOOKS = [
  {
    id: '13',
    title: 'Buffer Over Flow',
    author: 'S. K. Lewis',
    rating: '4.6',
    image: require('../../assets/Books/Book13.jpg'),
    category: 'Romance',
    readingOptions: [],
  },
];

export const getReadingBook = book => (
  READING_BOOKS.find(item => (
    String(item.id) === String(book?.id) ||
    item.title.toLowerCase() === String(book?.title || '').trim().toLowerCase()
  )) || null
);

export const getReadingOptions = book => (
  book?.readingOptions?.length ? book.readingOptions : getReadingBook(book)?.readingOptions || []
);
