# remake.sh : body, cloth and head copy of the master
cd /tmp/claude-0/s/778878865129/scratchpad/studio; export HUM=1 JD=js OMP_NUM_THREADS=3
python3 mkart.py && python3 -m py_compile art.py photo.py sneaker.py garm.py || exit 1
../bl/v/bin/python ../mhr/ik.py js Master | cut -c1-110; DUMP=dump/Master.npz ../bl/v/bin/python art.py Master 100 100 1 0 out/x 2>&1 | grep -E "Error|line [0-9]"; ../bl/v/bin/python sym.py Master; ../bl/v/bin/python garm.py Master 2>&1 | grep Error; cp js/Master.json js/Head.json; cp dump/Master.npz dump/Head.npz
