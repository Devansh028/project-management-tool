const fs = require('fs');
const path = require('path');

const walkSync = function(dir, filelist) {
  let files = fs.readdirSync(dir);
  filelist = filelist || [];
  files.forEach(function(file) {
    if (fs.statSync(path.join(dir, file)).isDirectory()) {
      filelist = walkSync(path.join(dir, file), filelist);
    }
    else {
      filelist.push(path.join(dir, file));
    }
  });
  return filelist;
};

const files = walkSync(__dirname);
files.forEach(file => {
  if (file.endsWith('.js') && file !== path.join(__dirname, 'fixImports.js') && file !== path.join(__dirname, 'App.js') && file !== path.join(__dirname, 'index.js')) {
    let content = fs.readFileSync(file, 'utf8');
    let originalContent = content;
    
    // Fix CSS imports
    content = content.replace(/import '\.\/([^']+)\.css'/g, "import '../../styles/$1.css'");
    content = content.replace(/import '\.\.\/User\/([^']+)\.css'/g, "import '../../styles/$1.css'");
    
    // Fix NavBar and PrivateComponent imports
    content = content.replace(/import NavBar from '\.\.\/Components\/NavBar'/g, "import NavBar from 'components/layout/NavBar'");
    content = content.replace(/import PrivateComponent from '\.\/Components\/PrivateComponent'/g, "import PrivateComponent from 'components/common/PrivateComponent'");
    
    // Fix cross-page imports (Sidebar, Asidebar, UserNavBar, etc.)
    // If they are in the same folder now (pages/Dashboard), we can just leave them as './Sidebar' unless they were '../User/Sidebar'
    content = content.replace(/import Sidebar from '\.\.\/User\/Sidebar'/g, "import Sidebar from './Sidebar'");
    content = content.replace(/import Asidebar from '\.\.\/Admin\/Asidebar'/g, "import Asidebar from './Asidebar'");
    content = content.replace(/import UserNavBar from '\.\.\/User\/UserNavBar'/g, "import UserNavBar from './UserNavBar'");
    
    // Axios URL fixes
    if (content.includes('axios.post("http://localhost:7000') || content.includes('axios.get("http://localhost:7000') || content.includes('axios.delete("http://localhost:7000') || content.includes('axios.put("http://localhost:7000') || content.includes('axios.defaults.withCredentials')) {
       // Add import api from '../../api/axios' if not exists
       if (!content.includes("import api from '../../api/axios'")) {
           content = "import api from '../../api/axios';\n" + content;
       }
       content = content.replace(/import axios from 'axios';?\n?/g, "");
       content = content.replace(/axios\.defaults\.withCredentials\s*=\s*true;?\n?/g, "");
       content = content.replace(/axios\.post\("http:\/\/localhost:7000/g, "api.post(\"");
       content = content.replace(/axios\.get\("http:\/\/localhost:7000/g, "api.get(\"");
       content = content.replace(/axios\.delete\("http:\/\/localhost:7000/g, "api.delete(\"");
       content = content.replace(/axios\.put\("http:\/\/localhost:7000/g, "api.put(\"");
    }

    if (originalContent !== content) {
      fs.writeFileSync(file, content, 'utf8');
    }
  }
});
