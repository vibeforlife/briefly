export function Brand() {
  return (
    <b
      className="brand"
      onDoubleClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
    >
      <svg width="35" height="35" viewBox="0 0 40 40" aria-hidden="true">
        <rect width="40" height="40" rx="12" fill="#5745ec" />
        <path d="M9 10h24l-6 7H9zm0 10h18l-6 7H9z" fill="white" />
        <circle cx="28" cy="27" r="4" fill="#c4fa76" />
      </svg>
      Briefly<span>4U</span>
    </b>
  );
}
