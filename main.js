const GRAPHES = {
    konigsberg: {
        name: "Königsberg (original — impossível)",
        vertices: [
            { id: "A", x: 140, y: 120 },
            { id: "B", x: 360, y: 110 },
            { id: "C", x: 150, y: 300 },
            { id: "D", x: 360, y: 300 },
        ],
        edges: [
            { id: "e1", u: "A", v: "B" },
            { id: "e2", u: "A", v: "B" },
            { id: "e3", u: "A", v: "C" },
            { id: "e4", u: "A", v: "D" },
            { id: "e5", u: "B", v: "C" },
            { id: "e6", u: "B", v: "D" },
            { id: "e7", u: "C", v: "D" },
        ],
    },
    konigsberg_simplificado: {
        name: "Königsberg (−1 ponte — caminho possível)",
        vertices: [
            { id: "A", x: 140, y: 120 },
            { id: "B", x: 360, y: 110 },
            { id: "C", x: 150, y: 300 },
            { id: "D", x: 360, y: 300 },
        ],
        edges: [
            { id: "e1", u: "A", v: "B" },
            { id: "e2", u: "A", v: "B" },
            { id: "e3", u: "A", v: "C" },
            { id: "e4", u: "A", v: "D" },
            { id: "e5", u: "B", v: "C" },
            { id: "e6", u: "B", v: "D" },
            // Removed e7: { id: "e7", u: "C", v: "D" },
        ],
    },
};

let currentGraph = JSON.parse(JSON.stringify(GRAPHES.konigsberg)); // Deep copy
let currentVertex = null;
let usedEdges = new Set();
let history = []; // For undo functionality

const svg = document.getElementById("graph-svg");
const vertexDegreesUl = document.getElementById("vertex-degrees");
const eulerVerdictSpan = document.getElementById("euler-verdict");
const bridgesRemainingSpan = document.getElementById("bridges-remaining");
const winMessage = document.getElementById("win-message");
const stuckMessage = document.getElementById("stuck-message");
const resetButton = document.getElementById("reset-button");
const undoButton = document.getElementById("undo-button");

function calculateDegrees() {
    const degrees = {};
    currentGraph.vertices.forEach(v => degrees[v.id] = 0);
    currentGraph.edges.forEach(edge => {
        degrees[edge.u]++;
        degrees[edge.v]++;
    });
    return degrees;
}

function updateEulerVerdict() {
    const degrees = calculateDegrees();
    let oddDegrees = 0;
    for (const vertexId in degrees) {
        if (degrees[vertexId] % 2 !== 0) {
            oddDegrees++;
        }
    }

    let verdict = "";
    if (oddDegrees === 0) {
        verdict = "0 ímpares → circuito euleriano possível";
    } else if (oddDegrees === 2) {
        verdict = "2 ímpares → caminho euleriano possível";
    } else {
        verdict = ">2 ímpares → impossível";
    }
    eulerVerdictSpan.textContent = verdict;
}

function drawGraph() {
    svg.innerHTML = ""; // Clear existing graph

    // Draw edges
    currentGraph.edges.forEach(edge => {
        const v1 = currentGraph.vertices.find(v => v.id === edge.u);
        const v2 = currentGraph.vertices.find(v => v.id === edge.v);

        const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
        line.setAttribute("x1", v1.x);
        line.setAttribute("y1", v1.y);
        line.setAttribute("x2", v2.x);
        line.setAttribute("y2", v2.y);
        line.setAttribute("stroke", "#666");
        line.setAttribute("stroke-width", "8");
        line.setAttribute("data-edge-id", edge.id);
        line.classList.add("edge");
        line.style.pointerEvents = "stroke";

        if (usedEdges.has(edge.id)) {
            line.classList.add("used");
        }

        // Check if edge is clickable
        const isClickable = !usedEdges.has(edge.id) && 
                            (currentVertex === null || edge.u === currentVertex || edge.v === currentVertex);
        if (!isClickable) {
            line.classList.add("disabled");
        }

        line.addEventListener("click", (e) => {
            e.stopPropagation();
            handleEdgeClick(edge.id);
        });
        svg.appendChild(line);

        // Add invisible larger click area for easier clicking
        const clickArea = document.createElementNS("http://www.w3.org/2000/svg", "line");
        clickArea.setAttribute("x1", v1.x);
        clickArea.setAttribute("y1", v1.y);
        clickArea.setAttribute("x2", v2.x);
        clickArea.setAttribute("y2", v2.y);
        clickArea.setAttribute("stroke", "transparent");
        clickArea.setAttribute("stroke-width", "20");
        clickArea.style.cursor = "pointer";
        clickArea.addEventListener("click", (e) => {
            e.stopPropagation();
            handleEdgeClick(edge.id);
        });
        svg.appendChild(clickArea);
    });

    // Draw vertices
    currentGraph.vertices.forEach(vertex => {
        const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        circle.setAttribute("cx", vertex.x);
        circle.setAttribute("cy", vertex.y);
        circle.setAttribute("r", "20");
        circle.classList.add("vertex");
        svg.appendChild(circle);

        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", vertex.x);
        text.setAttribute("y", vertex.y);
        text.textContent = vertex.id;
        text.classList.add("vertex-label");
        svg.appendChild(text);
    });

    updateInfo();
}

function handleEdgeClick(edgeId) {
    if (usedEdges.has(edgeId)) return;

    const edge = currentGraph.edges.find(e => e.id === edgeId);
    let isValidMove = false;
    let previousVertex = currentVertex;

    if (currentVertex === null) {
        // First move, can start from any bridge
        currentVertex = edge.u; // Arbitrarily pick one end as the starting point
        isValidMove = true;
    } else {
        // Subsequent moves, must be incident to currentVertex
        if (edge.u === currentVertex) {
            currentVertex = edge.v;
            isValidMove = true;
        } else if (edge.v === currentVertex) {
            currentVertex = edge.u;
            isValidMove = true;
        }
    }

    if (isValidMove) {
        usedEdges.add(edgeId);
        history.push({ edgeId, previousVertex });
        drawGraph();
    } else {
        // Optionally, provide feedback that the move is invalid
        console.log("Invalid move: Edge not incident to current vertex.");
    }
}

function updateInfo() {
    const degrees = calculateDegrees();
    vertexDegreesUl.innerHTML = "";
    for (const vertexId in degrees) {
        const li = document.createElement("li");
        li.textContent = `${vertexId}: ${degrees[vertexId]}`;
        vertexDegreesUl.appendChild(li);
    }

    updateEulerVerdict();

    const remainingBridges = currentGraph.edges.length - usedEdges.size;
    bridgesRemainingSpan.textContent = remainingBridges;

    winMessage.classList.add("hidden");
    stuckMessage.classList.add("hidden");

    if (remainingBridges === 0 && usedEdges.size === currentGraph.edges.length) {
        winMessage.classList.remove("hidden");
    } else if (remainingBridges > 0 && !hasValidMoves()) {
        stuckMessage.classList.remove("hidden");
    }
}

function hasValidMoves() {
    if (currentVertex === null) return true; // Can always make a first move

    for (const edge of currentGraph.edges) {
        if (!usedEdges.has(edge.id)) {
            if (currentVertex === null || edge.u === currentVertex || edge.v === currentVertex) {
                return true;
            }
        }
    }
    return false;
}

function resetGame() {
    currentGraph = JSON.parse(JSON.stringify(GRAPHES.konigsberg)); // Reset to original graph
    currentVertex = null;
    usedEdges.clear();
    history = [];
    drawGraph();
}

function undoLastMove() {
    if (history.length > 0) {
        const lastMove = history.pop();
        usedEdges.delete(lastMove.edgeId);
        currentVertex = lastMove.previousVertex;
        drawGraph();
    }
}

// Event Listeners
resetButton.addEventListener("click", resetGame);
undoButton.addEventListener("click", undoLastMove);

// Initial draw
drawGraph();


