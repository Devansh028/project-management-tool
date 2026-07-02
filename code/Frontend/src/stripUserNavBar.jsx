const fs = require('fs');
const path = require('path');

const directory = path.join(__dirname, 'pages', 'Dashboard');

fs.readdirSync(directory).forEach(file => {
  if (file.endsWith('.js')) {
    const filePath = path.join(directory, file);
    let content = fs.readFileSync(filePath, 'utf-8');
    
    // Remove import statement
    content = content.replace(/import UserNavBar from '\.\/UserNavBar';?/g, '');
    content = content.replace(/import NavBar from '\.\/UserNavBar';?/g, '');
    
    // Remove component usage
    content = content.replace(/<UserNavBar\s*\/?>(<\/UserNavBar>)?/g, '');
    content = content.replace(/<NavBar\s*\/?>(<\/NavBar>)?/g, '');
    
    fs.writeFileSync(filePath, content);
  }
});
console.log("Stripped UserNavBar from Dashboard components.");
