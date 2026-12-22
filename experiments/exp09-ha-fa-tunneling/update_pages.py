import glob
import os

pages = glob.glob(r'c:\Users\SRIRAM\OneDrive\Desktop\DCN_NEW\Mobile_IP_Virtual_Lab\pages\*.html')
for p in pages:
    with open(p, 'r', encoding='utf-8') as f:
        content = f.read()
    target = '<script src="../shinchi/frontend/js/shinchi-widget.js"'
    replacement = '<script src="../shinchi/frontend/js/shinchi-kb-data.js"></script>\n  <script src="../shinchi/frontend/js/shinchi-widget.js"'
    if 'shinchi-kb-data.js' not in content and target in content:
        content = content.replace(target, replacement)
        with open(p, 'w', encoding='utf-8') as f:
            f.write(content)
        print('Updated:', os.path.basename(p))

# Also check root index.html if needed
root_index = r'c:\Users\SRIRAM\OneDrive\Desktop\DCN_NEW\Mobile_IP_Virtual_Lab\index.html'
with open(root_index, 'r', encoding='utf-8') as f:
    rcontent = f.read()
# Note: Landing page should NOT have Shinchi chatbot as per user request!
print('Root index has shinchi:', 'shinchi' in rcontent)
