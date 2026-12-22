import json
import os

base_kb = r'c:\Users\SRIRAM\OneDrive\Desktop\DCN_NEW\Mobile_IP_Virtual_Lab\shinchi\knowledge_base'
with open(os.path.join(base_kb, 'shinchi_greetings_dataset.json'), 'r', encoding='utf-8') as f:
    greetings = json.load(f)

with open(os.path.join(base_kb, 'shinchi_mobile_ip_dataset.json'), 'r', encoding='utf-8') as f:
    m1 = json.load(f)

with open(os.path.join(base_kb, 'shinchi_mobile_ip_dataset_v2.json'), 'r', encoding='utf-8') as f:
    m2 = json.load(f)

technical = m1 + m2

out_path = r'c:\Users\SRIRAM\OneDrive\Desktop\DCN_NEW\Mobile_IP_Virtual_Lab\shinchi\frontend\js\shinchi-kb-data.js'
with open(out_path, 'w', encoding='utf-8') as f:
    f.write('/* Auto-generated Mobile IP & Greetings RAG Knowledge Base */\n')
    f.write('(function(root) {\n')
    f.write('  var GREETINGS = ' + json.dumps(greetings, ensure_ascii=False) + ';\n')
    f.write('  var TECHNICAL = ' + json.dumps(technical, ensure_ascii=False) + ';\n')
    f.write('  if (typeof window !== "undefined") {\n')
    f.write('    window.SHINCHI_KB_GREETINGS = GREETINGS;\n')
    f.write('    window.SHINCHI_KB_TECHNICAL = TECHNICAL;\n')
    f.write('  }\n')
    f.write('  if (typeof module !== "undefined" && module.exports) {\n')
    f.write('    module.exports = { GREETINGS: GREETINGS, TECHNICAL: TECHNICAL };\n')
    f.write('  }\n')
    f.write('})(typeof window !== "undefined" ? window : this);\n')

print(f'Successfully built shinchi-kb-data.js: {len(greetings)} greetings, {len(technical)} technical entries.')
