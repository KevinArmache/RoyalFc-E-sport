// Remonté à chaque navigation : chaque écran du dashboard entre en fondu.
export default function AdminTemplate({ children }) {
  return <div className="animate-page-in">{children}</div>;
}
