const GOVERNMENT_ID_TYPES = [
  'Aadhaar Card',
  'PAN Card',
  'Voter ID',
  'Driving Licence',
  'Passport',
];

const IMAGE_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const hasValidImageSignature = (buffer, mimeType) => {
  if (!Buffer.isBuffer(buffer)) return false;

  if (mimeType === 'image/jpeg') {
    return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }

  if (mimeType === 'image/png') {
    return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }

  if (mimeType === 'image/webp') {
    return (
      buffer.length >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    );
  }

  return false;
};

module.exports = {
  GOVERNMENT_ID_TYPES,
  IMAGE_MIME_TYPES,
  hasValidImageSignature,
};
