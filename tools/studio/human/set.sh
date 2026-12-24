cd /tmp/claude-0/s/778878865129/scratchpad/studio
printf "%s\n" ${NAMES:-Bodyweight_Squat Incline_Dumbbell_Press Pullups Pushups 3_4_Sit-Up Single-Leg_Calf_Raise} | OMP_NUM_THREADS=1 xargs -P 3 -I{} sh -c "timeout 300 ../bl/v/bin/python photo.py {} ${1:-560} ${2:-8} ${3:-out/ph} 2>&1 | grep -E 'Error|line [0-9]|lowest'"
