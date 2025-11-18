import { useParams } from 'react-router-dom';

export default function Author() {
  const { slug } = useParams();
  return (
    <div className="max-w-7xl mx-auto px-4 py-6">
      <h1 className="text-3xl font-semibold mb-4">Author: {slug}</h1>
      <p>Author bio and articles coming soon.</p>
    </div>
  );
}
