const fs = require('fs');
const path = require('path');

const stripCss = (directory) => {
  if (!fs.existsSync(directory)) return;
  fs.readdirSync(directory).forEach(file => {
    const filePath = path.join(directory, file);
    if (fs.statSync(filePath).isDirectory()) {
      stripCss(filePath);
    } else if (file.endsWith('.js')) {
      let content = fs.readFileSync(filePath, 'utf-8');
      
      // Remove local CSS imports like import './sidebar.css' or import '../../styles/...'
      content = content.replace(/import\s+['"][^'"]+\.css['"];?\s*/g, (match) => {
        if (match.includes('react-toastify')) return match; // Keep toastify CSS
        return '';
      });
      
      fs.writeFileSync(filePath, content);
    }
  });
};

stripCss(path.join(__dirname, 'pages'));
console.log("Stripped local CSS imports from pages.");
