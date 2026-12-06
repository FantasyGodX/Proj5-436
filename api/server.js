// Local development entry point. Vercel uses api/index.js instead.
import app from './src/app.js';

const port = process.env.PORT || 3001;
app.listen(port, () => console.log(`API listening on http://localhost:${port}`));
