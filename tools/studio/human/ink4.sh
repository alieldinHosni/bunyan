# ink4.sh SIZE SAMPLES : the drawn figure from four sides (delts lit), then the face
cd /tmp/claude-0/s/778878865129/scratchpad/studio; rm -f out/ink_sheet.png out/ink_done; for f in "" _cloth; do cp dump/Master$f.npz dump/MasterS$f.npz; done
sed 's/photo.py Master /photo.py MasterS /; s#/Master.png#/MasterS.png#' views.sh > /tmp/claude-0/s/778878865129/scratchpad/studio/views_s.sh
export HUM=1 JD=js; bash views_s.sh $1 $2 out/ink; touch out/ink_done
