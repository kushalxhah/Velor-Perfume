import { useEffect, useState } from 'react';

export default function UserAvatar({
  src,
  name,
  email,
  imgClassName = '',
  fallbackClassName = '',
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const initial = (name || email || 'V').trim()[0]?.toUpperCase() || 'V';

  if (src && !imgFailed) {
    return (
      <img
        src={src}
        alt={name || email || 'VELOR Member'}
        className={imgClassName}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
      />
    );
  }

  return <span className={fallbackClassName}>{initial}</span>;
}
