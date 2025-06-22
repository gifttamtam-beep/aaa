import { spawn } from 'child_process';

function runCommand(command, args = []) {
  return new Promise((resolve, reject) => {
    const process = spawn(command, args, { stdio: 'inherit' });
    
    process.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Command failed with exit code ${code}`));
      }
    });
  });
}

async function setupDatabase() {
  console.log('Setting up database...');
  
  let attempts = 0;
  const maxAttempts = 10;
  
  while (attempts < maxAttempts) {
    try {
      console.log(`Attempt ${attempts + 1}/${maxAttempts}: Trying to push schema to database...`);
      await runCommand('npm', ['run', 'db:push']);
      console.log('Database schema setup completed successfully!');
      return;
    } catch (error) {
      attempts++;
      if (attempts < maxAttempts) {
        console.log(`Attempt failed, waiting 10 seconds before retry...`);
        await new Promise(resolve => setTimeout(resolve, 10000));
      } else {
        console.log('Max attempts reached. Database might be sleeping longer than expected.');
        console.log('You can try running "npm run db:push" manually once the database wakes up.');
      }
    }
  }
}

setupDatabase();