module.exports = function tmjJsonLoader(source) {
  JSON.parse(source)
  return `export default ${source}`
}
