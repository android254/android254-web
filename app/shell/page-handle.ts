// What a route can export as `handle`.
export type PageHandle = {
  // Without the top bar and footer.
  standalone?: boolean;
  // With the top bar only, for a page that fills the window.
  hideFooter?: boolean;
};
