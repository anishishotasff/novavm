// Allow importing *.module.css files
declare module '*.module.css' {
  const classes: Record<string, string>
  export default classes
}

// Allow importing plain *.css files
declare module '*.css' {
  const content: string
  export default content
}
