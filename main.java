 <script>
        const ORIGAMI_MODELS = [
            {
                id: 'crane',
                name: 'Classic Crane',
                category: 'Intermediate',
                difficulty: 'Intermediate',
                color: 0xf97316,
                steps: [
                    {
                        title: "1. The Base Square & Diagonal Fold",
                        description: "Start with paper color-side down. Fold diagonally in half to form a neat triangle, then unfold to create your main guide line.",
                        foldType: "Valley Fold",
                        targetAngle: "180°",
                        creaseSVG: '<line x1="0" y1="0" x2="100" y2="100" stroke="#f97316" stroke-width="2"/>',
                        meshPreset: 'diagonal'
                    },
                    {
                        title: "2. Counter-Diagonal Fold",
                        description: "Fold diagonally along the opposite corners, then open back up. You should now see an 'X' crease running across the paper.",
                        foldType: "Valley Fold",
                        targetAngle: "180°",
                        creaseSVG: '<line x1="0" y1="0" x2="100" y2="100" stroke="#f97316" stroke-width="2"/><line x1="100" y1="0" x2="0" y2="100" stroke="#f97316" stroke-width="2"/>',
                        meshPreset: 'cross_diagonal'
                    },
                    {
                        title: "3. Horizontal & Vertical Book Folds",
                        description: "Flip paper over. Fold in half horizontally and vertically (edge to edge). Unfold. This forms the foundational waterbomb grid.",
                        foldType: "Mountain Fold",
                        targetAngle: "90°",
                        creaseSVG: '<line x1="50" y1="0" x2="50" y2="100" stroke="#ec4899" stroke-width="2" stroke-dasharray="4"/><line x1="0" y1="50" x2="100" y2="50" stroke="#ec4899" stroke-width="2" stroke-dasharray="4"/>',
                        meshPreset: 'square_base_prep'
                    },
                    {
                        title: "4. Collapse into Square Base",
                        description: "Bring all four corners together along the crease lines so the paper collapses naturally into a compact diamond shape (Square Base).",
                        foldType: "Collapse Fold",
                        targetAngle: "3D Form",
                        creaseSVG: '<polygon points="50,0 100,50 50,100 0,50" fill="none" stroke="#f97316" stroke-width="2"/>',
                        meshPreset: 'square_base'
                    },
                    {
                        title: "5. Fold Wings & Taper Beak",
                        description: "Fold the outer edges toward the center vertical line on both sides to slim down the crane wings. Narrow the neck and head.",
                        foldType: "Petal / Taper Fold",
                        targetAngle: "45°",
                        creaseSVG: '<path d="M50,0 L25,50 L50,100 M50,0 L75,50 L50,100" stroke="#f97316" stroke-width="2"/>',
                        meshPreset: 'crane_taper'
                    },
                    {
                        title: "6. Complete: Wings & Neck Formed",
                        description: "Gently pull the wings outward and spread the neck and tail. Your finished 3D Origami Crane is complete!",
                        foldType: "Final Shaping",
                        targetAngle: "Complete",
                        creaseSVG: '<path d="M10,50 Q50,20 90,50" stroke="#10b981" stroke-width="3"/>',
                        meshPreset: 'crane_final'
                    }
                ]
            },
            {
                id: 'box',
                name: 'Masu Box',
                category: 'Beginner',
                difficulty: 'Beginner',
                color: 0xec4899,
                steps: [
                    {
                        title: "1. Blintz Fold (Four Corners)",
                        description: "Fold all four corners of the square paper into the exact center point to form a smaller square.",
                        foldType: "Valley Fold",
                        targetAngle: "90°",
                        creaseSVG: '<polygon points="50,0 100,50 50,100 0,50" stroke="#ec4899" stroke-width="2"/>',
                        meshPreset: 'blintz'
                    },
                    {
                        title: "2. Parallel Side Creases",
                        description: "Fold the top and bottom edges into the center line, crease firmly, then unfold. Repeat for the left and right sides.",
                        foldType: "Grid Crease",
                        targetAngle: "180°",
                        creaseSVG: '<line x1="33" y1="0" x2="33" y2="100" stroke="#ec4899" stroke-width="2"/><line x1="66" y1="0" x2="66" y2="100" stroke="#ec4899" stroke-width="2"/>',
                        meshPreset: 'box_creases'
                    },
                    {
                        title: "3. Raise Side Walls",
                        description: "Open top and bottom flaps outward. Lift the side edges vertically up to a 90° angle to create two opposite walls of the box.",
                        foldType: "Wall Fold",
                        targetAngle: "90° Vertical",
                        creaseSVG: '<rect x="25" y="25" width="50" height="50" stroke="#ec4899" stroke-width="2"/>',
                        meshPreset: 'box_walls'
                    },
                    {
                        title: "4. Complete: 3D Box Assembled",
                        description: "Fold the remaining end flaps over the top edge and tuck them into the bottom center of the box to lock the 3D structure.",
                        foldType: "Locking Fold",
                        targetAngle: "Complete",
                        creaseSVG: '<path d="M25,25 L75,25 L75,75 L25,75 Z" stroke="#10b981" stroke-width="2"/>',
                        meshPreset: 'box_final'
                    }
                ]
            },
            {
                id: 'frog',
                name: 'Jumping Frog',
                category: 'Intermediate',
                difficulty: 'Intermediate',
                color: 0x10b981,
                steps: [
                    {
                        title: "1. Top Half Waterbomb Crease",
                        description: "Fold the top rectangle diagonally both ways to form an X crease on the top half of the paper.",
                        foldType: "Valley Fold",
                        targetAngle: "180°",
                        creaseSVG: '<line x1="0" y1="0" x2="100" y2="50" stroke="#10b981" stroke-width="2"/><line x1="100" y1="0" x2="0" y2="50" stroke="#10b981" stroke-width="2"/>',
                        meshPreset: 'frog_crease'
                    },
                    {
                        title: "2. Form Triangle Head",
                        description: "Collapse the sides of the top half inward to create a triangular head flap resting over the bottom body rectangle.",
                        foldType: "Collapse Fold",
                        targetAngle: "3D Form",
                        creaseSVG: '<polygon points="50,0 100,50 0,50" stroke="#10b981" stroke-width="2"/>',
                        meshPreset: 'frog_head'
                    },
                    {
                        title: "3. Fold Front & Back Legs",
                        description: "Fold the points of the triangle upward to form front legs. Fold the lower body into a narrow diamond for hind legs.",
                        foldType: "Leg Angle Fold",
                        targetAngle: "45°",
                        creaseSVG: '<path d="M0,50 L25,20 M100,50 L75,20" stroke="#10b981" stroke-width="2"/>',
                        meshPreset: 'frog_legs'
                    },
                    {
                        title: "4. Complete: Springing Frog",
                        description: "Fold the rear section up and create a springy Z-pleat. Tap the back to make your finished 3D Origami Frog jump!",
                        foldType: "Z-Pleat",
                        targetAngle: "Complete",
                        creaseSVG: '<line x1="0" y1="75" x2="100" y2="75" stroke="#10b981" stroke-width="3"/>',
                        meshPreset: 'frog_final'
                    }
                ]
            }
        ];

        const QUIZ_QUESTIONS = [
            {
                question: "What symbol or line type traditionally represents a Mountain Fold in crease patterns?",
                options: ["Solid continuous line", "Dashed-and-dotted line", "Red highlighted line", "Zigzag line"],
                correct: 1,
                explanation: "Mountain folds are drawn as dash-dot lines, while Valley folds are solid lines."
            },
            {
                question: "Which foundational base is shared by both the Origami Crane and the Japanese Flapping Bird?",
                options: ["Waterbomb Base", "Blintz Base", "Square Base (Prelim Fold)", "Kite Base"],
                correct: 2,
                explanation: "The Square Base is the starting foundation for cranes and flapping birds."
            }
        ];

        let state = {
            currentScreen: 'screen-welcome',
            selectedDifficulty: 'All',
            currentModelIndex: 0,
            currentStepIndex: 0,
            foldProgress: 1.0,
            isPlaying: false,
            animTimer: null,
            userGallery: []
        };

        // Global Navigation Handler
        window.navigateToScreen = function(screenId) {
            document.querySelectorAll('.screen-page').forEach(el => el.classList.add('hidden'));
            const target = document.getElementById(screenId);
            if (target) {
                target.classList.remove('hidden');
                state.currentScreen = screenId;
            }

            if (screenId === 'screen-fold') {
                setTimeout(onWindowResize, 20);
            }
            if (screenId === 'screen-gallery') {
                renderGalleryView();
            }
            lucide.createIcons();
        };

        window.selectDifficulty = function(diff) {
            state.selectedDifficulty = diff;
            renderChooseScreen();
            window.navigateToScreen('screen-choose');
        };

        window.handlePhotoUpload = function(event) {
            const file = event.target.files[0];
            if (!file) return;

            const reader = new FileReader();
            reader.onload = function(e) {
                const model = ORIGAMI_MODELS[state.currentModelIndex];
                state.userGallery.unshift({
                    title: model.name,
                    date: new Date().toLocaleDateString(),
                    src: e.target.result
                });

                document.getElementById('uploadStatus').classList.remove('hidden');
                setTimeout(() => {
                    document.getElementById('uploadStatus').classList.add('hidden');
                }, 3000);

                renderGalleryView();
            };
            reader.readAsDataURL(file);
        };

        function renderChooseScreen() {
            const container = document.getElementById('modelGridContainer');
            container.innerHTML = '';

            const filtered = ORIGAMI_MODELS.filter(m => state.selectedDifficulty === 'All' || m.difficulty === state.selectedDifficulty);

            filtered.forEach((model) => {
                const globalIndex = ORIGAMI_MODELS.findIndex(m => m.id === model.id);
                const card = document.createElement('div');
                card.className = "glass-card border border-slate-800 hover:border-orange-500/50 rounded-2xl p-6 cursor-pointer hover:scale-102 transition-all flex flex-col justify-between";
                card.onclick = () => {
                    selectModel(globalIndex);
                    window.navigateToScreen('screen-fold');
                };
                card.innerHTML = `
                    <div>
                        <div class="flex items-center justify-between mb-4">
                            <span class="text-xs font-bold px-2.5 py-1 rounded-md bg-orange-500/10 text-orange-400 border border-orange-500/20">${model.difficulty}</span>
                            <span class="text-xs text-slate-400 font-mono">${model.steps.length} Steps</span>
                        </div>
                        <h3 class="heading-font text-2xl font-bold text-white mb-2">${model.name}</h3>
                        <p class="text-xs text-slate-400 leading-relaxed">${model.steps[0].description}</p>
                    </div>
                    <div class="mt-6 pt-4 border-t border-slate-800/80 flex items-center justify-between text-xs font-semibold text-orange-400">
                        <span>Start Fold</span>
                        <i data-lucide="arrow-right" class="w-4 h-4"></i>
                    </div>
                `;
                container.appendChild(card);
            });
            lucide.createIcons();
        }

        // --- THREE.JS 3D ENGINE ---
        let scene, camera, renderer, paperMesh, paperGroup;
        let isDragging = false, previousMousePosition = { x: 0, y: 0 };
        let rendererInitialized = false;

        function init3D() {
            if (rendererInitialized) return;
            const container = document.getElementById('canvasContainer');
            if (!container) return;

            scene = new THREE.Scene();
            scene.background = new THREE.Color(0x090d16);

            camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 1000);
            camera.position.set(0, 7, 11);
            camera.lookAt(0, 0, 0);

            renderer = new THREE.WebGLRenderer({ antialias: true });
            renderer.setSize(container.clientWidth, container.clientHeight);
            renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
            renderer.shadowMap.enabled = true;
            container.appendChild(renderer.domElement);
            rendererInitialized = true;

            const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
            scene.add(ambientLight);

            const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
            dirLight.position.set(10, 20, 15);
            dirLight.castShadow = true;
            scene.add(dirLight);

            const gridHelper = new THREE.GridHelper(20, 20, 0x1e293b, 0x0f172a);
            gridHelper.position.y = -2;
            scene.add(gridHelper);

            paperGroup = new THREE.Group();
            scene.add(paperGroup);

            updatePaperMesh();
            setup3DInteractivity(container);
            window.addEventListener('resize', onWindowResize);
            animate();
        }

        function updatePaperMesh() {
            if (!rendererInitialized) return;
            if (paperMesh) paperGroup.remove(paperMesh);

            const model = ORIGAMI_MODELS[state.currentModelIndex];
            const step = model.steps[state.currentStepIndex];
            const progress = state.foldProgress;

            const geometry = new THREE.BufferGeometry();
            let vertices = [];

            const material = new THREE.MeshStandardMaterial({
                color: model.color,
                side: THREE.DoubleSide,
                roughness: 0.35,
                metalness: 0.15,
                flatShading: true
            });

            switch(step.meshPreset) {
                case 'diagonal': {
                    const foldAngle = progress * Math.PI;
                    const yVal = Math.sin(foldAngle) * 3;
                    vertices = new Float32Array([
                        -3, 0, -3,   3, 0, 3,   -3, 0, 3,
                        -3, 0, -3,   3, 0, 3,   3 * Math.cos(foldAngle), yVal, -3 * Math.cos(foldAngle)
                    ]);
                    break;
                }
                case 'cross_diagonal': {
                    const foldAngle = progress * (Math.PI * 0.7);
                    vertices = new Float32Array([
                        -3, 0, 0,   3, 0, 0,   0, Math.sin(foldAngle)*3, -3*Math.cos(foldAngle),
                        -3, 0, 0,   3, 0, 0,   0, Math.sin(foldAngle)*3,  3*Math.cos(foldAngle)
                    ]);
                    break;
                }
                case 'square_base_prep': {
                    const foldAngle = progress * (Math.PI * 0.5);
                    vertices = new Float32Array([
                        -3, 0, 0,   3, 0, 0,   0, Math.sin(foldAngle)*2.5, -3*Math.cos(foldAngle),
                        -3, 0, 0,   3, 0, 0,   0, Math.sin(foldAngle)*2.5,  3*Math.cos(foldAngle)
                    ]);
                    break;
                }
                case 'square_base': {
                    const foldAngle = progress * 1.2;
                    vertices = new Float32Array([
                        0, 3 * (1 - foldAngle*0.5), 0,   -2.5, 0, -2.5,   2.5, 0, -2.5,
                        0, 3 * (1 - foldAngle*0.5), 0,   2.5, 0, -2.5,    2.5, 0, 2.5,
                        0, 3 * (1 - foldAngle*0.5), 0,   2.5, 0, 2.5,    -2.5, 0, 2.5,
                        0, 3 * (1 - foldAngle*0.5), 0,   -2.5, 0, 2.5,   -2.5, 0, -2.5
                    ]);
                    break;
                }
                case 'crane_taper': {
                    vertices = new Float32Array([
                        0, 0, -3,   -2.5, 1.2, 0,   0, 0, 3,
                        0, 0, -3,    2.5, 1.2, 0,   0, 0, 3,
                        0, 0, -3,   -0.5, 2.0, -3.5, 0.5, 2.0, -3.5,
                        0, 0, 3,    -0.5, 1.8, 3.5,  0.5, 1.8, 3.5
                    ]);
                    break;
                }
                case 'crane_final': {
                    const wingSpread = 1.0 + progress * 2.5;
                    const wingHeight = progress * 1.2;
                    vertices = new Float32Array([
                        0, 0.5, -1.8,   0, -0.5, 0,   0, 0.5, 1.8,
                        0, 0.5, -1.8,   -wingSpread, wingHeight, 0,   0, 0.5, 1.8,
                        0, 0.5, -1.8,   -wingSpread, wingHeight, 0,   0, -0.5, 0,
                        0, 0.5, -1.8,    wingSpread, wingHeight, 0,   0, 0.5, 1.8,
                        0, 0.5, -1.8,    wingSpread, wingHeight, 0,   0, -0.5, 0,
                        0, 0.5, -1.8,   -0.3, 2.8, -3.2,   0.3, 2.8, -3.2,
                        -0.3, 2.8, -3.2, 0.3, 2.8, -3.2,   0, 2.2, -4.0,
                        0, 0.5, 1.8,    -0.3, 2.4, 3.5,    0.3, 2.4, 3.5
                    ]);
                    break;
                }
                case 'blintz': {
                    const f = progress;
                    vertices = new Float32Array([
                        -3, 0, -3,   0, 0, -3 + f*3,   -3 + f*3, 0, 0,
                         3, 0, -3,   0, 0, -3 + f*3,    3 - f*3, 0, 0,
                         3, 0,  3,   0, 0,  3 - f*3,    3 - f*3, 0, 0,
                        -3, 0,  3,   0, 0,  3 - f*3,   -3 + f*3, 0, 0
                    ]);
                    break;
                }
                case 'box_creases': {
                    vertices = new Float32Array([
                        -2.5, 0, -2.5,   2.5, 0, -2.5,   2.5, 0, 2.5,
                        -2.5, 0, -2.5,   2.5, 0, 2.5,   -2.5, 0, 2.5
                    ]);
                    break;
                }
                case 'box_walls': {
                    const h = progress * 1.8;
                    vertices = new Float32Array([
                        -2, 0, -2,   2, 0, -2,   2, 0, 2,
                        -2, 0, -2,   2, 0, 2,   -2, 0, 2,
                        -2, 0, -2,   2, 0, -2,   2, h, -2,
                        -2, 0, 2,    2, 0, 2,    2, h, 2,
                        -2, 0, -2,  -2, 0, 2,   -2, h, 2,
                         2, 0, -2,   2, 0, 2,    2, h, 2
                    ]);
                    break;
                }
                case 'box_final': {
                    const wallH = 1.8;
                    const lipIn = progress * 1.8;
                    vertices = new Float32Array([
                        -1.8, 0, -1.8,   1.8, 0, -1.8,   1.8, 0, 1.8,
                        -1.8, 0, -1.8,   1.8, 0, 1.8,   -1.8, 0, 1.8,
                        -1.8, 0, -1.8,   1.8, 0, -1.8,   1.8, wallH, -1.8,
                        -1.8, 0, -1.8,   1.8, wallH, -1.8, -1.8, wallH, -1.8,
                        -1.8, 0, 1.8,    1.8, 0, 1.8,    1.8, wallH, 1.8,
                        -1.8, 0, 1.8,    1.8, wallH, 1.8,  -1.8, wallH, 1.8,
                        -1.8, 0, -1.8,  -1.8, 0, 1.8,   -1.8, wallH, 1.8,
                        -1.8, 0, -1.8,  -1.8, wallH, 1.8, -1.8, wallH, -1.8,
                         1.8, 0, -1.8,   1.8, 0, 1.8,    1.8, wallH, 1.8,
                         1.8, 0, -1.8,   1.8, wallH, 1.8,  1.8, wallH, -1.8,
                        -1.8, wallH, -1.8,   1.8, wallH, -1.8,   1.8, wallH, -1.8 + lipIn,
                        -1.8, wallH,  1.8,   1.8, wallH,  1.8,   1.8, wallH,  1.8 - lipIn
                    ]);
                    break;
                }
                case 'frog_crease':
                case 'frog_head': {
                    vertices = new Float32Array([
                        0, 1, -2,   -3, 0, 1,   3, 0, 1,
                        -2, 0, 1,    2, 0, 1,   0, 1, 3.5
                    ]);
                    break;
                }
                case 'frog_legs': {
                    vertices = new Float32Array([
                        0, 1.2, -2,  -2.5, 0.4, 0.5,   2.5, 0.4, 0.5,
                        -2.5, 0.4, 0.5, -3.2, 0.2, -1.2, -1.8, 0.4, 0.5,
                         2.5, 0.4, 0.5,  3.2, 0.2, -1.2,  1.8, 0.4, 0.5
                    ]);
                    break;
                }
                case 'frog_final': {
                    const springStep = progress * 0.4;
                    vertices = new Float32Array([
                        0, 1.2 + springStep, -1.5,   -2.2, 0.6 + springStep, 0.5,    2.2, 0.6 + springStep, 0.5,
                        -2.2, 0.6 + springStep, 0.5,  2.2, 0.6 + springStep, 0.5,   0, 0.4, 2.5,
                        -2.2, 0.6 + springStep, 0.5,   -3.4, 0.2 + springStep, -0.8,  -1.5, 0.4, 0.5,
                         2.2, 0.6 + springStep, 0.5,    3.4, 0.2 + springStep, -0.8,   1.5, 0.4, 0.5,
                        0, 0.4, 2.5,   -2.8, 0.8 + springStep, 3.2,   -1.8, 0.2, 3.8,
                        0, 0.4, 2.5,    2.8, 0.8 + springStep, 3.2,    1.8, 0.2, 3.8
                    ]);
                    break;
                }
                default: {
                    vertices = new Float32Array([
                        -3, 0, -3,   3, 0, -3,   3, 0, 3,
                        -3, 0, -3,   3, 0, 3,   -3, 0, 3
                    ]);
                }
            }

            geometry.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
            geometry.computeVertexNormals();

            paperMesh = new THREE.Mesh(geometry, material);
            paperMesh.castShadow = true;
            paperMesh.receiveShadow = true;
            paperGroup.add(paperMesh);
        }

        function setup3DInteractivity(container) {
            container.addEventListener('mousedown', (e) => {
                isDragging = true;
                previousMousePosition = { x: e.clientX, y: e.clientY };
            });

            container.addEventListener('mousemove', (e) => {
                if (!isDragging) return;
                const deltaX = e.clientX - previousMousePosition.x;
                const deltaY = e.clientY - previousMousePosition.y;

                paperGroup.rotation.y += deltaX * 0.01;
                paperGroup.rotation.x += deltaY * 0.01;

                previousMousePosition = { x: e.clientX, y: e.clientY };
            });

            window.addEventListener('mouseup', () => { isDragging = false; });

            container.addEventListener('touchstart', (e) => {
                if (e.touches.length === 1) {
                    isDragging = true;
                    previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
                }
            });

            container.addEventListener('touchmove', (e) => {
                if (!isDragging || e.touches.length !== 1) return;
                const deltaX = e.touches[0].clientX - previousMousePosition.x;
                const deltaY = e.touches[0].clientY - previousMousePosition.y;

                paperGroup.rotation.y += deltaX * 0.01;
                paperGroup.rotation.x += deltaY * 0.01;

                previousMousePosition = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            });

            container.addEventListener('touchend', () => { isDragging = false; });

            container.addEventListener('wheel', (e) => {
                if (camera) {
                    camera.position.z = Math.min(Math.max(camera.position.z + e.deltaY * 0.01, 5), 22);
                }
            });
        }

        function onWindowResize() {
            const container = document.getElementById('canvasContainer');
            if (!container || !renderer || !camera) return;
            camera.aspect = container.clientWidth / container.clientHeight;
            camera.updateProjectionMatrix();
            renderer.setSize(container.clientWidth, container.clientHeight);
        }

        function animate() {
            requestAnimationFrame(animate);
            if (renderer && scene && camera) {
                renderer.render(scene, camera);
            }
        }

        // --- UI & STEP RENDERING ---
        function renderUI() {
            const model = ORIGAMI_MODELS[state.currentModelIndex];
            const step = model.steps[state.currentStepIndex];

            document.getElementById('modelBadge').innerText = model.name;
            document.getElementById('stepCounter').innerText = `Step ${state.currentStepIndex + 1} of ${model.steps.length}`;
            document.getElementById('stepTitle').innerText = step.title;
            document.getElementById('stepDescription').innerText = step.description;
            document.getElementById('foldType').innerText = step.foldType;
            document.getElementById('foldAngle').innerText = step.targetAngle;
            document.getElementById('creaseSVG').innerHTML = step.creaseSVG;

            const progressPct = ((state.currentStepIndex + 1) / model.steps.length) * 100;
            document.getElementById('progressBar').style.width = `${progressPct}%`;

            document.getElementById('prevStepBtn').disabled = state.currentStepIndex === 0;
            const nextBtn = document.getElementById('nextStepBtn');
            if (state.currentStepIndex === model.steps.length - 1) {
                nextBtn.innerHTML = `Complete Fold! <i data-lucide="check-circle-2" class="w-4 h-4"></i>`;
                nextBtn.className = "flex-1 py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm shadow-lg shadow-emerald-600/20 transition-all flex items-center justify-center gap-2";
            } else {
                nextBtn.innerHTML = `Next Step <i data-lucide="arrow-right" class="w-4 h-4"></i>`;
                nextBtn.className = "flex-1 py-2.5 px-4 rounded-xl bg-orange-500 hover:bg-orange-400 text-slate-950 font-bold text-sm shadow-lg shadow-orange-500/20 transition-all flex items-center justify-center gap-2";
            }

            document.getElementById('foldSlider').value = 100;
            document.getElementById('progressPercent').innerText = '100%';
            state.foldProgress = 1.0;

            lucide.createIcons();
            updatePaperMesh();
        }

        function selectModel(idx) {
            state.currentModelIndex = idx;
            state.currentStepIndex = 0;
            if (paperGroup) paperGroup.rotation.set(0,0,0);
            if (!rendererInitialized) {
                init3D();
            }
            renderUI();
        }

        function renderGalleryView() {
            const model = ORIGAMI_MODELS[state.currentModelIndex];
            document.getElementById('galleryModelName').innerText = model.name;

            const grid = document.getElementById('savedGalleryGrid');
            grid.innerHTML = '';

            if (state.userGallery.length === 0) {
                grid.innerHTML = `<p class="text-xs text-slate-500 col-span-full">No saved photos yet. Upload your first folded creation above!</p>`;
                return;
            }

            state.userGallery.forEach((item) => {
                const card = document.createElement('div');
                card.className = "glass-card border border-slate-800 rounded-xl overflow-hidden p-2";
                card.innerHTML = `
                    <img src="${item.src}" class="w-full aspect-square object-cover rounded-lg mb-2">
                    <p class="text-[11px] font-bold text-white truncate">${item.title}</p>
                    <p class="text-[9px] text-slate-400">${item.date}</p>
                `;
                grid.appendChild(card);
            });
        }

        // --- EVENT LISTENERS ---
        function setupEventListeners() {
            document.getElementById('prevStepBtn').addEventListener('click', () => {
                if (state.currentStepIndex > 0) {
                    state.currentStepIndex--;
                    renderUI();
                }
            });

            document.getElementById('nextStepBtn').addEventListener('click', () => {
                const model = ORIGAMI_MODELS[state.currentModelIndex];
                if (state.currentStepIndex < model.steps.length - 1) {
                    state.currentStepIndex++;
                    renderUI();
                } else {
                    window.navigateToScreen('screen-gallery');
                }
            });

            const slider = document.getElementById('foldSlider');
            slider.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                state.foldProgress = val / 100;
                document.getElementById('progressPercent').innerText = `${Math.round(val)}%`;
                updatePaperMesh();
            });

            const playBtn = document.getElementById('playAnimationBtn');
            playBtn.addEventListener('click', () => {
                if (state.isPlaying) {
                    clearInterval(state.animTimer);
                    state.isPlaying = false;
                    document.getElementById('playIcon').setAttribute('data-lucide', 'play');
                } else {
                    state.isPlaying = true;
                    document.getElementById('playIcon').setAttribute('data-lucide', 'pause');
                    let currentVal = 0;
                    slider.value = 0;
                    state.animTimer = setInterval(() => {
                        currentVal += 2;
                        slider.value = currentVal;
                        state.foldProgress = currentVal / 100;
                        document.getElementById('progressPercent').innerText = `${currentVal}%`;
                        updatePaperMesh();
                        if (currentVal >= 100) {
                            clearInterval(state.animTimer);
                            state.isPlaying = false;
                            document.getElementById('playIcon').setAttribute('data-lucide', 'play');
                            lucide.createIcons();
                        }
                    }, 20);
                }
                lucide.createIcons();
            });

            document.getElementById('resetCameraBtn').addEventListener('click', () => {
                if (paperGroup) paperGroup.rotation.set(0, 0, 0);
                if (camera) {
                    camera.position.set(0, 7, 11);
                    camera.lookAt(0, 0, 0);
                }
            });

            const quizModal = document.getElementById('quizModal');
            document.getElementById('toggleQuizBtn').addEventListener('click', openQuiz);
            document.getElementById('closeQuizBtn').addEventListener('click', () => {
                quizModal.classList.add('hidden');
            });
        }

        function openQuiz() {
            const quizModal = document.getElementById('quizModal');
            const questionData = QUIZ_QUESTIONS[Math.floor(Math.random() * QUIZ_QUESTIONS.length)];
            
            document.getElementById('quizQuestionText').innerText = questionData.question;
            const container = document.getElementById('quizOptionsContainer');
            const feedback = document.getElementById('quizFeedback');
            feedback.className = "hidden p-3 rounded-xl text-xs font-medium mb-4";
            container.innerHTML = '';

            questionData.options.forEach((opt, idx) => {
                const btn = document.createElement('button');
                btn.className = "w-full text-left p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-orange-500/50 hover:bg-slate-800/50 text-sm text-slate-200 transition-all flex items-center justify-between";
                btn.innerHTML = `<span>${opt}</span> <i data-lucide="circle" class="w-4 h-4 text-slate-600"></i>`;
                btn.onclick = () => {
                    if (idx === questionData.correct) {
                        feedback.className = "p-3 rounded-xl text-xs font-medium mb-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300";
                        feedback.innerText = "✨ Correct! " + questionData.explanation;
                    } else {
                        feedback.className = "p-3 rounded-xl text-xs font-medium mb-4 bg-rose-500/10 border border-rose-500/30 text-rose-300";
                        feedback.innerText = "❌ Not quite. " + questionData.explanation;
                    }
                    feedback.classList.remove('hidden');
                };
                container.appendChild(btn);
            });

            quizModal.classList.remove('hidden');
            lucide.createIcons();
        }

        window.onload = function() {
            init3D();
            renderUI();
            setupEventListeners();
            lucide.createIcons();
        };
    </script>
</body>
</html>
