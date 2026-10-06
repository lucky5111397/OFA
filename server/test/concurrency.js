// No imports needed

async function run() {
    console.log("Starting concurrency test...");
    const reqs = [];
    for (let i = 0; i < 15; i++) {
        reqs.push(
            fetch('http://localhost:5000/api/resume/parse', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ rawText: `Sample text for concurrency test ${i}. Very fast parsing.` })
            }).then(r => r.json())
        );
    }
    
    try {
        const results = await Promise.all(reqs);
        const successes = results.filter(r => r.success).length;
        console.log(`Concurrency Test Complete: ${successes}/15 succeeded.`);
        if (successes !== 15) {
            console.error(results);
            process.exit(1);
        }
    } catch (e) {
        console.error("Test failed:", e);
        process.exit(1);
    }
}

run();
