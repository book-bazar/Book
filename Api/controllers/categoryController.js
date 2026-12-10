const { sendSuccess, sendError } = require('../utils/response');

const categories = [
  { id: '1', name: 'Fiction' },
  { id: '2', name: 'Non-Fiction' },
  { id: '3', name: 'Academic' },
  { id: '4', name: 'Mystery' },
  { id: '5', name: 'Romance' },
  { id: '6', name: 'Self Help' },
];

const getCategories = async (req, res) => {
  try {
    return sendSuccess(res, 200, 'Categories fetched successfully', categories);
  } catch (error) {
    return sendError(res, 500, error.message);
  }
};

module.exports = {
  categories,
  getCategories,
};
