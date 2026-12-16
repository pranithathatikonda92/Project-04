import { Link } from 'react-router-dom';
import PropTypes from 'prop-types';

export default function PostCard({ post }) {
  const date = new Date(post.created_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <Link to={`/post/${post.slug}`} className="post-card">
      <span className="stamp">{post.tag}</span>
      <h3>{post.title}</h3>
      <p>{post.excerpt}</p>
      <div className="post-card-meta">
        <span>{post.author_name}</span>
        <span>{date} · {post.read_minutes} min</span>
      </div>
    </Link>
  );
}

PostCard.propTypes = {
  post: PropTypes.shape({
    created_at: PropTypes.string.isRequired,
    slug: PropTypes.string.isRequired,
    tag: PropTypes.string.isRequired,
    title: PropTypes.string.isRequired,
    excerpt: PropTypes.string.isRequired,
    author_name: PropTypes.string.isRequired,
    read_minutes: PropTypes.number.isRequired,
  }).isRequired,
};
