type WordmarkProps = {
  size?: 'sm' | 'lg';
  as?: 'h1' | 'div';
};

/** Three stacked pebbles with a trail blaze painted on the base stone. */
export const CairnGlyph = ({ className }: { className?: string }) => (
  <svg
    className={`cairn-glyph ${className ?? ''}`}
    viewBox="0 0 32 40"
    aria-hidden="true"
    focusable="false"
  >
    <path
      className="glyph-stone"
      d="M3.5 33.5c0-4.2 5.6-6.6 12.6-6.6s12.4 2.3 12.4 6.3c0 3.4-5 5.3-12.6 5.3S3.5 36.9 3.5 33.5z"
    />
    <path
      className="glyph-stone"
      d="M7.4 21.6c.4-3.2 4.3-5 8.9-4.9 4.9.1 8.3 2.1 8.1 5.2-.2 2.8-3.9 4.4-8.7 4.3-5-.1-8.6-1.9-8.3-4.6z"
    />
    <path
      className="glyph-stone"
      d="M11 11.2c.2-2.6 2.5-4.3 5.3-4.2 3 .1 5 1.8 4.8 4.3-.2 2.3-2.4 3.7-5.2 3.6-3-.1-5.1-1.5-4.9-3.7z"
    />
    <path className="glyph-blaze" d="M12.2 35.2l3.9-3.6 3.9 3.6" />
  </svg>
);

export const Wordmark = ({ size = 'sm', as = 'div' }: WordmarkProps) => {
  const Tag = as;
  return (
    <Tag className={`wordmark wordmark-${size}`}>
      <CairnGlyph />
      <span>Cairn</span>
    </Tag>
  );
};
